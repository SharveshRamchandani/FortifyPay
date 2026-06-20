# ==============================================================================
# FortifyPay Infrastructure Deployment - Terraform Variables
# ==============================================================================

variable "aws_region" {
  description = "Target AWS Cloud region for resource provisioning"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Target environment deployment tag"
  type        = string
  default     = "production"
}

variable "vpc_cidr" {
  description = "Network base CIDR allocation block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "eks_cluster_name" {
  description = "Identifier name for EKS cluster orchestration plane"
  type        = string
  default     = "fortifypay-cluster"
}

variable "db_instance_class" {
  description = "RDS DB instance computing size profile"
  type        = string
  default     = "db.t4g.medium"
}

variable "redis_node_type" {
  description = "ElastiCache Redis cluster node size profile"
  type        = string
  default     = "cache.t4g.medium"
}
