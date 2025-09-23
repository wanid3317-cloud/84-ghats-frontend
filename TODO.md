# Fix Frontend API Calls for Ngrok Mobile Access

## Tasks
- [x] Set VITE_API_URL in .env to backend ngrok URL
- [x] Update CORS in server/index.ts to allow frontend ngrok URL
- [x] Update ghat-browser.tsx to use VITE_API_URL instead of "/api"
- [x] Check and fix other components using "/api"
- [x] Test the configuration by running the app

## Notes
- Frontend ngrok: https://06cadc1100f1.ngrok-free.app
- Backend ngrok: https://5e85bbc9cd06.ngrok-free.app
- Ensure all API calls use the backend ngrok URL in production
