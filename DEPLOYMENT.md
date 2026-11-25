# Deployment checklist

## Render backend
- Root directory: `backend`
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- `FRONTEND_ORIGINS`: exact Vercel origin, no trailing slash
- `APP_PUBLIC_URL`: exact Vercel origin
- Health check: `/health`

## Vercel frontend
- Root directory: `frontend`
- Framework: Next.js
- `NEXT_PUBLIC_API_BASE_URL`: Render service base URL, no trailing slash

## Order
1. Deploy Render once with `FRONTEND_ORIGINS` temporarily set to `http://localhost:3000` if the Vercel URL does not exist yet.
2. Deploy Vercel with the Render URL.
3. Update Render `FRONTEND_ORIGINS` and `APP_PUBLIC_URL` to the final Vercel URL.
4. Redeploy/restart Render.
5. Open the Vercel app, check API status, choose provider/model, enter your own key, and test single chat before collective mode.

CORS origins must match exactly, including `https://` and any `www` prefix.
