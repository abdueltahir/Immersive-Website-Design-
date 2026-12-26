#!/usr/bin/env bash
# One-time setup, run in AWS CloudShell. Lets this repository's main branch upload to the
# site's bucket, with no AWS keys stored in GitHub. Safe to run again.
set -euo pipefail

BUCKET=abdueltahir.com
ROLE=github-portfolio-publish
# This repository uses GitHub's subject format with permanent ids, so a different
# repository that later takes the same name can't use the role.
SUBJECT='repo:abdueltahir@308480903/Immersive-Website-Design-@1310219636:ref:refs/heads/main'
ISSUER=token.actions.githubusercontent.com

ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
PROVIDER="arn:aws:iam::$ACCOUNT:oidc-provider/$ISSUER"

if ! aws s3api head-bucket --bucket "$BUCKET" --expected-bucket-owner "$ACCOUNT" >/dev/null; then
  echo "The bucket $BUCKET is not in this AWS account ($ACCOUNT). Sign in to the account that owns it." >&2
  exit 1
fi

echo "1/4 Trusting GitHub sign-in"
if ! aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$PROVIDER" >/dev/null 2>&1; then
  aws iam create-open-id-connect-provider --url "https://$ISSUER" --client-id-list sts.amazonaws.com >/dev/null
fi

echo "2/4 Looking for CloudFront"
DISTRIBUTION=$(aws cloudfront list-distributions --output text \
  --query "DistributionList.Items[?contains(Aliases.Items || \`[]\`, '$BUCKET')].Id | [0]")
[ "$DISTRIBUTION" = None ] && DISTRIBUTION=

echo "3/4 Creating the role (upload only, no delete)"
TRUST=$(cat <<JSON
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Federated":"$PROVIDER"},
"Action":"sts:AssumeRoleWithWebIdentity","Condition":{"StringEquals":{
"$ISSUER:aud":"sts.amazonaws.com","$ISSUER:sub":"$SUBJECT"}}}]}
JSON
)
STATEMENTS="{\"Effect\":\"Allow\",\"Action\":\"s3:PutObject\",\"Resource\":\"arn:aws:s3:::$BUCKET/*\"}"
if [ -n "$DISTRIBUTION" ]; then
  STATEMENTS="$STATEMENTS,{\"Effect\":\"Allow\",\"Action\":\"cloudfront:CreateInvalidation\",\"Resource\":\"arn:aws:cloudfront::$ACCOUNT:distribution/$DISTRIBUTION\"}"
fi
if aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name "$ROLE" --policy-document "$TRUST"
else
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$TRUST" >/dev/null
fi
aws iam put-role-policy --role-name "$ROLE" --policy-name upload-site \
  --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[$STATEMENTS]}"

echo "4/4 Turning on bucket versioning, so a replaced file can be restored"
aws s3api put-bucket-versioning --bucket "$BUCKET" --versioning-configuration Status=Enabled

echo
echo "Done. Add this in GitHub as repository variables:"
echo "  AWS_ROLE_ARN = arn:aws:iam::$ACCOUNT:role/$ROLE"
if [ -n "$DISTRIBUTION" ]; then echo "  CLOUDFRONT_DISTRIBUTION_ID = $DISTRIBUTION"; fi
