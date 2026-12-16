output "terraform_plan_role_arn" {
  description = "Role GitHub Actions assumes to run terraform plan on PRs"
  value       = aws_iam_role.terraform_plan.arn
}