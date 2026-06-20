# ==============================================================================
# FortifyPay Infrastructure Deployment - Terraform Outputs
# ==============================================================================

output "vpc_id" {
  description = "Identifier of the created VPC"
  value       = aws_vpc.main.id
}

output "eks_cluster_endpoint" {
  description = "Kubernetes API server connection endpoint"
  value       = aws_eks_cluster.main.endpoint
}

output "eks_cluster_certificate_authority" {
  description = "EKS Cluster CA certificate data block"
  value       = aws_eks_cluster.main.certificate_authority[0].data
}

output "db_instance_endpoint" {
  description = "PostgreSQL RDS connection endpoint"
  value       = aws_db_instance.postgres.endpoint
}

output "redis_primary_endpoint" {
  description = "ElastiCache primary cluster connection address"
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}
