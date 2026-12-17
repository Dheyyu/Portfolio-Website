# Portfolio Website

My personal portfolio, live at **[oladayoayorinde.com](https://oladayoayorinde.com)**.

I built the first version by clicking through the AWS console. It worked, but the storage bucket was public, nothing was written down, and every deploy was a manual upload. So I rebuilt how it's run, the way a production system would be: every piece of infrastructure in Terraform, no stored credentials, every change reviewed before it reaches AWS, and nothing changes in production without my approval.

The site never went down during the rebuild.

## Architecture

```mermaid
flowchart LR
    visitor([Visitor]) --> r53[Route 53<br/>DNS]
    r53 --> cf[CloudFront<br/>CDN + TLS + security headers]
    cf -- "signed requests (OAC)" --> s3[(S3 bucket<br/>private)]
    acm[ACM certificate] -.-> cf
```

- **S3** stores the site files. The bucket is private: Block Public Access is on, and the bucket policy only allows my CloudFront distribution, scoped by `AWS:SourceArn`.
- **CloudFront** serves the site over HTTPS (TLS 1.2+) and reaches S3 through **Origin Access Control**, which signs every request.
- A **response headers policy** adds HSTS, a Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy. It scores **A+** on [securityheaders.com](https://securityheaders.com/?q=oladayoayorinde.com).
- **ACM** provides the certificate and **Route 53** handles DNS, both managed in Terraform.

Running cost is about **$0.60/month**.

## CI/CD

```mermaid
flowchart TD
    pr[Pull request] --> checks["Checks<br/>Terraform: fmt, validate, tflint<br/>Site: HTML validation, link check"]
    checks --> plan["terraform plan<br/>(read-only role)<br/>posted as a PR comment"]
    plan --> merge{Merge to main}
    merge -- "site/ changed" --> deploy["Sync to S3 +<br/>invalidate CloudFront"]
    merge -- "infra/site changed" --> plan2["Plan again on main,<br/>save the plan"]
    plan2 --> approve{{"Manual approval<br/>(production environment)"}}
    approve --> apply["Apply the saved plan<br/>(apply role)"]
```

| Workflow | Runs on | What it does |
|---|---|---|
| [`terraform-ci.yml`](.github/workflows/terraform-ci.yml) | PRs touching `infra/` | fmt, validate, tflint on both root modules, then `terraform plan`, commented on the PR |
| [`site-ci.yml`](.github/workflows/site-ci.yml) | PRs touching `site/` | HTML validation and offline link checks |
| [`deploy-site.yml`](.github/workflows/deploy-site.yml) | Merge to `main` touching `site/` | Syncs `site/` to S3 and invalidates the CloudFront cache |
| [`terraform-apply.yml`](.github/workflows/terraform-apply.yml) | Merge to `main` touching `infra/site/` | Plans, waits for my approval, then applies exactly that plan |

`main` is protected. Changes only land through a pull request with green checks, and nobody can push to it directly, including me.

## Security decisions

**No stored AWS credentials.** GitHub Actions authenticates with **OIDC**. Each run gets short-lived credentials for one IAM role, and each role trusts only a specific GitHub context:

| Role | Trusted context (`sub`) | Can do |
|---|---|---|
| Deploy | `main` branch | List the site bucket, write/delete its objects, invalidate one distribution |
| Terraform plan | Pull requests and `main` | Read the site's infrastructure and state. No object access, no writes except the state lock |
| Terraform apply | The `production` environment only, so only after approval | Scoped writes to the site's resources. It **cannot** delete the bucket, create or delete distributions, request certificates, or touch IAM |

**The pipeline can't change its own permissions.** All three roles live in `infra/bootstrap`, which is only ever applied by hand. CI applies `infra/site`, which contains no IAM at all. If the roles lived where CI applies, an approved PR could quietly grant CI more access.

**You approve the plan you read.** The apply job uses the plan saved before approval. If anything changes in between, Terraform refuses to apply a stale plan.

## Repository layout

```
site/                    The website: index.html, styles.css, main.js, images, resume
infra/
  bootstrap/             Applied manually. State bucket, GitHub OIDC provider, CI roles
  site/                  Applied by CI. S3, CloudFront, ACM, Route 53, headers policy
.github/workflows/       CI and CD pipelines (see above)
```

Each Terraform root module has its own remote state in S3, with native S3 locking.

## Working on it

Requirements: Terraform `~> 1.17`, AWS CLI v2 with short-term credentials (`aws login`).

**Site changes:** edit files in `site/`, open a PR, merge. Deployment is automatic.

**Infrastructure changes (`infra/site`):**
1. Change the Terraform, run `terraform plan` locally if you like, and open a PR
2. Review the plan CI posts on the PR
3. Merge, then approve the deployment in GitHub Actions once you've read the plan on the run page

**Bootstrap changes (`infra/bootstrap`):** open a PR as normal. After merge, apply by hand from `main`:
```sh
cd infra/bootstrap
terraform init
terraform plan
terraform apply
```

## How it got here

The site started as a hand-built setup with a publicly readable bucket, no infrastructure as code, and manual uploads. The rebuild went in this order:

1. **Audit:** found the public bucket, the long-lived access keys and the drift between repo and live site
2. **Remote state:** a locked-down S3 bucket for Terraform state
3. **Import:** brought every existing resource under Terraform using `import` blocks until `plan` showed no changes
4. **Harden:** moved CloudFront to OAC with an expand/contract migration, made the bucket private, and added security headers (F → A+)
5. **Site CI/CD:** OIDC deploys on merge, HTML and link checks on PRs
6. **Terraform CI/CD:** plan on PRs, approval-gated apply on merge, least-privilege roles

### What's next

- Monitoring: alarms and a health check for the contact form
- A custom 404 page and IPv6 (AAAA) records
- Pinning GitHub Actions to commit SHAs, with Dependabot keeping them updated
