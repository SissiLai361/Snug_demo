import { createSnugServer } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const { server } = createSnugServer();
server.listen(port, () => {
  console.log(`Snug server on http://localhost:${port}  (live sync at /ws)`);
});
