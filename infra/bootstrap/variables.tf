variable "state_bucket_name" {
  description = "Name of the S3 bucket that stores Terraform state"
  type        = string
  default     = "oladayo-portfolio-tfstate"
}

variable "region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "site_bucket_name" {
  description = "Name of the S3 bucket that hosts the website"
  type        = string
  default     = "oladayo-portfolio-website"
}

variable "cloudfront_distribution_id" {
  description = "CloudFront distribution the deploy role may invalidate"
  type        = string
  default     = "EUBCKS1W0ZUM7"
}

variable "domain_name" {
  description = "Site domain; used to look up its Route 53 zone"
  type        = string
  default     = "oladayoayorinde.com"
}