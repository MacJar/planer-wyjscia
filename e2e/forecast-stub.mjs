/* global process, console, URL */
// Stub of the Open-Meteo forecast endpoint for e2e: 12 gusty hours (wind 8 kn = 3°B, gusts 18 kn = 5°B).
import http from "node:http";

const port = Number(process.env.STUB_PORT ?? 4599);
http
  .createServer((req, res) => {
    // Agreed point for "the forecast is down".
    const { searchParams } = new URL(req.url, "http://stub");
    if (searchParams.get("latitude") === "0" && searchParams.get("longitude") === "0") {
      res.writeHead(503).end();
      return;
    }
    const start = Date.UTC(2027, 0, 5, 10);
    const time = Array.from({ length: 12 }, (_, i) => new Date(start + i * 3600e3).toISOString().slice(0, 16));
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        hourly: {
          time,
          wind_speed_10m: time.map(() => 8),
          wind_gusts_10m: time.map(() => 18),
          wind_direction_10m: time.map(() => 270),
        },
      }),
    );
  })
  .listen(port, () => {
    console.log(`forecast stub on :${port}`);
  });
