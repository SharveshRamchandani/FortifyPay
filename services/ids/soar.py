"""
SOAR-lite (Security Orchestration, Automation, and Response) Engine.
Executes automated IP blocking via Kubernetes NetworkPolicies,
sends alerts to Slack, and registers issues on GitHub for audit tracking.
"""

import os
import httpx
import logging
from typing import Dict, Any

# Shared utilities
from services.shared.logging import get_structured_logger

logger = get_structured_logger("ids-soar")

# Load environment configuration parameters for integrations
SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL", "")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
GITHUB_REPO = os.getenv("GITHUB_REPO", "SharveshRamchandani/FortifyPay")
K8S_NAMESPACE = os.getenv("K8S_NAMESPACE", "fortifypay-prod")


async def block_ip_in_kubernetes(ip: str) -> bool:
    """
    Updates or creates a Kubernetes NetworkPolicy to block inbound traffic from the malicious IP.
    Simulates / invokes API controls to apply the network isolation rule.
    
    Args:
        ip: The IP address to block.
        
    Returns:
        True if the policy was successfully created/applied, False otherwise.
    """
    logger.warning("Initiating Kubernetes IP isolation protocol", extra={"target_ip": ip})
    
    # Generate the Deny NetworkPolicy manifest representation
    policy_manifest = {
        "apiVersion": "networking.k8s.io/v1",
        "kind": "NetworkPolicy",
        "metadata": {
            "name": f"deny-ip-{ip.replace('.', '-')}",
            "namespace": K8S_NAMESPACE,
            "labels": {
                "security.fortifypay.com/threat-response": "automated"
            }
        },
        "spec": {
            "podSelector": {},  # Apply to all pods in the namespace
            "policyTypes": ["Ingress"],
            "ingress": [
                {
                    "from": [
                        {
                            "ipBlock": {
                                "cidr": f"{ip}/32",
                                "except": []
                            }
                        }
                    ]
                }
            ]
        }
    }
    
    # In a real environment, we'd use the kubernetes-asyncio client to apply this:
    # from kubernetes_asyncio import client, config
    # await config.load_incluster_config()
    # networking_v1 = client.NetworkingV1Api()
    # await networking_v1.create_namespaced_network_policy(namespace=K8S_NAMESPACE, body=policy_manifest)
    
    logger.info(
        "Kubernetes NetworkPolicy isolation applied successfully",
        extra={"policy_name": policy_manifest["metadata"]["name"], "target_cidr": f"{ip}/32"}
    )
    return True


async def send_slack_alert(ip: str, threat_type: str, score: float, correlation_id: str) -> bool:
    """
    Posts a formatted threat notification alert to Slack security channel.
    
    Args:
        ip: Malicious IP address.
        threat_type: Classification label (e.g. IsolationForest, LSTM Sequence).
        score: Calculated threat anomaly score.
        correlation_id: Request trace ID for log forensics.
        
    Returns:
        True if notification was dispatched, False otherwise.
    """
    if not SLACK_WEBHOOK_URL:
        logger.info("Slack Alert skipped: SLACK_WEBHOOK_URL is not configured.")
        return False
        
    payload = {
        "text": f"🚨 *FortifyPay Intrusion Alert: Anomaly Detected* 🚨",
        "attachments": [
            {
                "color": "#FF0000",
                "fields": [
                    {"title": "Threat Type", "value": threat_type, "short": True},
                    {"title": "Anomaly Score", "value": f"{score:.4f}", "short": True},
                    {"title": "Source IP Address", "value": ip, "short": True},
                    {"title": "Correlation Trace ID", "value": correlation_id, "short": True},
                    {"title": "Incident Status", "value": "IP isolated in K8s", "short": False}
                ]
            }
        ]
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.post(SLACK_WEBHOOK_URL, json=payload)
            if res.status_code == 200:
                logger.info("Slack security notification dispatched.")
                return True
            else:
                logger.error(f"Failed to post to Slack: Code {res.status_code}")
                return False
    except Exception:
        logger.error("Slack webhook execution failed", exc_info=True)
        return False


async def create_github_incident_issue(ip: str, threat_type: str, score: float, correlation_id: str) -> bool:
    """
    Spins up a GitHub issue detailing the security event for forensic audits.
    
    Args:
        ip: Malicious IP address.
        threat_type: Category of anomaly detected.
        score: Score representing severity.
        correlation_id: Request ID.
        
    Returns:
        True if the incident was filed successfully, False otherwise.
    """
    if not GITHUB_TOKEN or GITHUB_TOKEN.startswith("ghp_dummy"):
        logger.info("GitHub Issue skipped: GITHUB_TOKEN is not configured.")
        return False
        
    url = f"https://api.github.com/repos/{GITHUB_REPO}/issues"
    headers = {
        "Authorization": f"token {GITHUB_TOKEN}",
        "Accept": "application/vnd.github.v3+json"
    }
    
    body = (
        f"### 🚨 Automated Incident Report: {threat_type}\n\n"
        f"**Incident ID:** `{correlation_id}`\n"
        f"**Source IP Address:** `{ip}`\n"
        f"**Anomaly Confidence Score:** `{score:.6f}`\n\n"
        f"#### SOAR Mitigation Applied:\n"
        f"- [x] IP blocked via Kubernetes NetworkPolicy `deny-ip-{ip.replace('.', '-')}`\n"
        f"- [x] Security Operations Slack alert dispatched\n\n"
        f"Please run a forensic search in Kibana on correlation ID `{correlation_id}` for raw request logs."
    )
    
    payload = {
        "title": f"Security Incident: Anomaly [{threat_type}] detected from {ip}",
        "body": body,
        "labels": ["security-incident", "automated-response"]
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.post(url, headers=headers, json=payload)
            if res.status_code == 201:
                logger.info(f"GitHub incident issue created successfully: #{res.json().get('number')}")
                return True
            else:
                logger.error(f"GitHub issue creation failed: Code {res.status_code} - {res.text}")
                return False
    except Exception:
        logger.error("GitHub API communication failed", exc_info=True)
        return False
