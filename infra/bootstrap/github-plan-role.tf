# WHO may assume the plan role (pull requests only)
data "aws_iam_policy_document" "terraform_plan_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:Dheyyu/Portfolio-Website:pull_request"]
    }
  }
}

resource "aws_iam_role" "terraform_plan" {
  name               = "portfolio-github-terraform-plan"
  assume_role_policy = data.aws_iam_policy_document.terraform_plan_trust.json
}

# WHAT the plan role may do: read only, plus the state lock
data "aws_iam_policy_document" "terraform_plan" {
  statement {
    sid       = "ReadSiteBucketConfig"
    actions   = ["s3:Get*", "s3:List*"]
    resources = ["arn:aws:s3:::${var.site_bucket_name}"]
  }

  statement {
    sid = "ReadSiteInfra"
    actions = [
      "cloudfront:Get*", "cloudfront:List*",
      "acm:Describe*", "acm:List*",
      "route53:Get*", "route53:List*",
    ]
    resources = ["*"]
  }

  statement {
    sid = "ReadIam"
    actions = [
      "iam:GetRole", "iam:GetRolePolicy",
      "iam:ListRolePolicies", "iam:ListAttachedRolePolicies",
      "iam:GetOpenIDConnectProvider", "iam:ListOpenIDConnectProviders",
    ]
    resources = ["*"]
  }

  statement {
    sid       = "ListStateBucket"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.tfstate.arn]
  }

  statement {
    sid       = "ReadSiteState"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.tfstate.arn}/site/terraform.tfstate"]
  }

  statement {
    sid       = "ManageStateLock"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.tfstate.arn}/site/terraform.tfstate.tflock"]
  }
}

resource "aws_iam_role_policy" "terraform_plan" {
  name   = "terraform-plan-readonly"
  role   = aws_iam_role.terraform_plan.id
  policy = data.aws_iam_policy_document.terraform_plan.json
}
