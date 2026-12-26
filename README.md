# abdueltahir.com

The published site is everything in `site/`. Saving a change there on `main` starts
[Publish site](.github/workflows/publish.yml), which:

1. **Collects covers.** It reads the `WIKI` title lists in `site/index.html`, gets the cover art for any new title from Wikipedia, and saves it in `site/assets/covers/`. A title without a picture keeps its drawn cover.
2. **Uploads to S3.** It copies `site/` to the `abdueltahir.com` bucket and checks that the live page matches. It never deletes anything in the bucket.

To change a book, film or record, edit its entry in `window.STUDY` and the Wikipedia page title at the same position in `WIKI`, both in `site/index.html`.

The headshot (`assets/images/`) and the PDFs (`assets/pdfs/`) are kept only in the bucket.

## One-time AWS setup

Uploads stay off until this is done.

1. Sign in to the AWS account that owns the bucket and open [CloudShell](https://us-east-1.console.aws.amazon.com/cloudshell/home?region=us-east-1).
2. Run [`aws/setup.sh`](aws/setup.sh):
   ```bash
   curl -fsSL https://raw.githubusercontent.com/abdueltahir/Immersive-Website-Design-/main/aws/setup.sh | bash
   ```
3. Add the values it prints as [repository variables](https://github.com/abdueltahir/Immersive-Website-Design-/settings/variables/actions).
4. Open [Publish site](https://github.com/abdueltahir/Immersive-Website-Design-/actions/workflows/publish.yml) and choose **Run workflow**.

The older version of the site is in `abdueltahir-website-repo/` and is not published.
