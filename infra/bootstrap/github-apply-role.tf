# WHO may assume the apply role: only jobs in the approved "production" environment
data "aws_iam_policy_document" "terraform_apply_trust" {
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
      values   = ["repo:Dheyyu/Portfolio-Website:environment:production"]
    }
  }
}

resource "aws_iam_role" "terraform_apply" {
  name               = "portfolio-github-terraform-apply"
  assume_role_policy = data.aws_iam_policy_document.terraform_apply_trust.json
}

# Look up the zone by name instead of hardcoding its ID
data "aws_route53_zone" "site" {
  name = var.domain_name
}

# WHAT the apply role may do: everything the plan role can read, plus scoped writes
data "aws_iam_policy_document" "terraform_apply" {
  source_policy_documents = [data.aws_iam_policy_document.terraform_plan.json]

  statement {
    sid       = "WriteSiteState"
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.tfstate.arn}/site/terraform.tfstate"]
  }

  statement {
    sid = "ConfigureSiteBucket"
    actions = [
      "s3:PutBucketPolicy", "s3:DeleteBucketPolicy",
      "s3:PutBucketVersioning", "s3:PutEncryptionConfiguration",
      "s3:PutBucketPublicAccessBlock", "s3:PutBucketTagging",
    ]
    resources = ["arn:aws:s3:::${var.site_bucket_name}"]
  }

  statement {
    sid       = "UpdateDistribution"
    actions   = ["cloudfront:UpdateDistribution", "cloudfront:TagResource", "cloudfront:UntagResource"]
    resources = ["arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/${var.cloudfront_distribution_id}"]
  }

  statement {
    sid = "ManageCloudFrontPolicies"
    actions = [
      "cloudfront:CreateResponseHeadersPolicy", "cloudfront:UpdateResponseHeadersPolicy", "cloudfront:DeleteResponseHeadersPolicy",
      "cloudfront:CreateOriginAccessControl", "cloudfront:UpdateOriginAccessControl", "cloudfront:DeleteOriginAccessControl",
    ]
    resources = ["*"]
  }

  statement {
    sid       = "TagCertificate"
    actions   = ["acm:AddTagsToCertificate", "acm:RemoveTagsFromCertificate"]
    resources = ["arn:aws:acm:us-east-1:${data.aws_caller_identity.current.account_id}:certificate/*"]
  }

  statement {
    sid       = "ManageDnsRecords"
    actions   = ["route53:ChangeResourceRecordSets", "route53:ChangeTagsForResource"]
    resources = [data.aws_route53_zone.site.arn]
  }
}

resource "aws_iam_role_policy" "terraform_apply" {
  name   = "terraform-apply-site"
  role   = aws_iam_role.terraform_apply.id
  policy = data.aws_iam_policy_document.terraform_apply.json
}