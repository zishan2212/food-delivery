# Hotray

A compact food delivery website with a vanilla Node.js server and no build step.

## Run it

```bash
npm start
```

Then open http://localhost:3000.

The server serves the frontend and accepts checkout requests at `POST /api/orders`. The menu uses remote Unsplash images, so an internet connection is needed for food photography.

The first screen is a lightweight demo login; any email and password work. Orders are kept in memory while the server runs and can be tracked through `GET /api/orders/:orderId`.
