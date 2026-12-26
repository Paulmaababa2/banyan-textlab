# Hosting Banyan TextLab on GitHub Pages (drag and drop)

Banyan TextLab is a fully static website. No build step, server or installation is needed. All libraries, fonts and data files are included in this folder, so the site works as soon as it is uploaded.

## Steps

1. Unzip `banyan_textlab_github_v5_3.zip`. A folder named `banyan-textlab` is created.
2. Sign in at https://github.com and choose **New repository**. Enter a name (for example `banyan-textlab`), set it to **Public**, and select **Create repository**. Do not add a README, so the repository stays empty.
3. On the empty repository page, select **uploading an existing file**.
4. Open the unzipped `banyan-textlab` folder, select **everything inside it** (not the folder itself), and drag the selection onto the upload page. `index.html` must sit at the top level of the repository.
5. Wait until all files are listed, then select **Commit changes**.
6. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select the branch **main** and the folder **/ (root)**, then select **Save**.
7. After one or two minutes the address appears at the top of the Pages screen, in the form `https://<your-user-name>.github.io/banyan-textlab/`.

## Checks after publishing

* Open the address, select **Load demo data**, and open **Output → Accuracy self-test**. All checks should pass (51 / 51).
* If the page looks unstyled, the files were uploaded inside an extra folder. Move them to the top level, or upload again from inside the folder.

## Hidden files

The folder contains three hidden items: `.nojekyll`, `.gitignore` and `.github/` (automatic accuracy tests). macOS Finder and Windows Explorer may hide them, so they can be missed during drag and drop.

* The website works without them.
* To include them, show hidden files first (macOS: Cmd + Shift + .; Windows: View → Show → Hidden items), then drag again.
* The `.github` workflow runs the accuracy tests on every change, under the repository's **Actions** tab.

## Limits

GitHub's browser upload accepts up to 100 files at a time and 25 MB per file. This package has 53 files and its largest file is 4.6 MB, so one upload is enough.

## Updating later

Upload the changed files in the same way. Files with the same name are replaced, and the site refreshes within a few minutes. If the browser keeps showing the old version, force a reload (Ctrl + F5, or Cmd + Shift + R on macOS).
