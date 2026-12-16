# Deploy GeoHazard and make the Android app

## 1. Prepare the production service

This application needs a host that supports a persistent disk because it stores
its SQLite database and uploaded hazard photos locally.  A Docker host, Render
with a persistent disk, Railway with a volume, or a VPS are suitable. Do not
use an ephemeral serverless host without moving the database and uploads to
managed storage.

Set these environment variables in the host dashboard:

```text
SECRET_KEY=<a-long-random-value>
PORT=8000
```

Generate a secret, for example:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Deploy using either `Dockerfile` or `Procfile`. For Docker, set `DB_NAME` and
`UPLOAD_FOLDER` to locations on a persistent mounted volume so both the
database and uploaded photos survive restarts.
The public site must use **HTTPS**: Android camera and GPS permissions require
a secure origin.

After the first deployment, sign in as `admin` with `admin123`, create a new
admin account, and remove or change the seeded account immediately.

### Fast path: Render

The repository includes `render.yaml`. Push this project to GitHub, then in
Render select **New > Blueprint**, choose that repository, and apply the
blueprint. Render generates `SECRET_KEY`, creates the persistent disk, and
shows the live `https://...onrender.com` address when deployment finishes.
Persistent disks require a paid Render web service; this app cannot safely run
on an ephemeral free host because it stores a SQLite database and photos.

## 2. Create the Android project

Install Node.js LTS (currently use an LTS release, not Node 26) and Android
Studio (including an Android SDK). In PowerShell, from the repository root:

```powershell
cd mobile
npm.cmd install --cache .npm-cache
```

Edit `mobile/capacitor.config.ts` and replace both occurrences of
`YOUR-DOMAIN.example` with the real HTTPS domain. Keep the URL without a
trailing slash.

Then create and open the native Android project:

```powershell
npm.cmd run android:add
npm.cmd run android:sync
npm.cmd run android:open
```

In Android Studio, wait for Gradle sync, then use **Build > Generate Signed
Bundle / APK > Android App Bundle**. Create a keystore and keep it safe; the
generated `.aab` is the file for Google Play Console.

The app is a secure native WebView of the deployed service, so logins, reports,
camera capture, GPS, and future server updates are shared with the web site.
Android will prompt users for camera and location permissions on first use.

## Local smoke test

```powershell
python -m pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`. Camera and location work on a real phone only
through HTTPS (or through the Android wrapper pointing at the deployed site).
