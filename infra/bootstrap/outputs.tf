output "terraform_plan_role_arn" {
  description = "Role GitHub Actions assumes to run terraform plan on PRs"
  value       = aws_iam_role.terraform_plan.arn
}

output "github_deploy_role_arn" {
  description = "Role GitHub Actions assumes to deploy the site"
  value       = aws_iam_role.github_deploy.arn
}

output "terraform_apply_role_arn" {
  description = "Role GitHub Actions assumes to apply infra/site after approval"
  value       = aws_iam_role.terraform_apply.arn
}