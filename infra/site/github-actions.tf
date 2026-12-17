# The deploy role moved to infra/bootstrap so CI can never edit its own permissions.
# These blocks drop it from this state WITHOUT deleting the real role.
removed {
  from = aws_iam_role.github_deploy

  lifecycle {
    destroy = false
  }
}

removed {
  from = aws_iam_role_policy.github_deploy

  lifecycle {
    destroy = false
  }
}