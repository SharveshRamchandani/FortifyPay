"""
AI Intrusion Detection System Service.
FastAPI wrapper exposing analytical evaluation and threat mitigation endpoints.
"""

from typing import List, Optional
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, status, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Shared utilities
from services.shared.logging import get_structured_logger
from services.shared.limiter import RateLimiter

# Local modules
from services.ids.detector import AnomalyDetector
from services.ids.soar import (
    block_ip_in_kubernetes,
    send_slack_alert,
    create_github_incident_issue
)

logger = get_structured_logger("ids-service")
detector = AnomalyDetector()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Fits anomaly boundaries with normal baseline profiles on server boot.
    """
    logger.info("Initializing Intrusion Detection Service...")
    detector.fit_baseline()
    logger.info("Intrusion Detection Service fully operational.")
    yield


app = FastAPI(
    title="FortifyPay AI Intrusion Detection Service",
    description="Analyzes security events in real-time, enforcing automated threat response controls.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Input / Output Validation Schemas ---

class LogEvent(BaseModel):
    """Schema representing structured request activity logs for threat evaluation."""
    ip: str = Field(..., description="Client IP address source")
    correlation_id: str = Field(..., description="Correlation Trace ID")
    user_id: Optional[str] = None
    amount: float = Field(0.0, description="Transaction transaction value (USD)")
    duration_ms: float = Field(0.0, description="Processing duration of the request")
    error_count: int = Field(0, description="Number of application exceptions raised")
    freq_per_min: int = Field(1, description="IP volume requests per minute")
    sequence: List[int] = Field(default_factory=list, description="Sequence path IDs of request lifecycle")


class AnalysisResponse(BaseModel):
    """Schema representing intrusion analysis result output."""
    is_anomaly: bool
    tabular_score: float
    sequence_score: float
    action_taken: str


# --- Ingestion & Inference Route ---

@app.post(
    "/analyze",
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(RateLimiter(limit=100, window=60))]
)
async def analyze_event(payload: LogEvent) -> dict:
    """
    Accepts log events from gatekeepers or downstream services.
    Scores metrics using AI, triggering K8s network isolation and Slack/GitHub alerts on threats.
    """
    logger.info(
        "Ingested log event for analysis",
        extra={"ip": payload.ip, "trace": payload.correlation_id}
    )

    # Evaluate tabular and path sequence anomalies
    tabular_score = detector.evaluate_tabular(
        amount=payload.amount,
        duration_ms=payload.duration_ms,
        error_count=payload.error_count,
        freq_per_min=payload.freq_per_min
    )
    
    sequence_score = detector.evaluate_sequence(payload.sequence)

    is_anomaly = tabular_score > 0.8 or sequence_score > 0.8
    action_taken = "none"

    if is_anomaly:
        logger.warning(
            "CRITICAL SECURITY ANOMALY DETECTED",
            extra={
                "ip": payload.ip,
                "tabular_score": tabular_score,
                "sequence_score": sequence_score,
                "correlation_id": payload.correlation_id
            }
        )
        
        # Trigger SOAR Automated Response actions
        action_taken = "isolated"
        try:
            # 1. Update Kubernetes NetworkPolicy configurations to block IP
            await block_ip_in_kubernetes(payload.ip)
            
            # 2. Dispatch rich notification message to Slack SecOps channels
            await send_slack_alert(
                ip=payload.ip,
                threat_type="AI Anomaly Detection Event",
                score=max(tabular_score, sequence_score),
                correlation_id=payload.correlation_id
            )
            
            # 3. Create incident record in GitHub issues list
            await create_github_incident_issue(
                ip=payload.ip,
                threat_type="AI Anomaly Detection Event",
                score=max(tabular_score, sequence_score),
                correlation_id=payload.correlation_id
            )
        except Exception:
            logger.error("SOAR automated orchestration task failed", exc_info=True)
            action_taken = "mitigation_failed"
            
    return {
        "is_anomaly": is_anomaly,
        "tabular_score": tabular_score,
        "sequence_score": sequence_score,
        "action_taken": action_taken
    }


@app.get("/health")
async def health_check() -> dict:
    """
    Kubernetes readiness/liveness health check probe endpoint.
    """
    return {"status": "healthy", "service": "ids-service"}
