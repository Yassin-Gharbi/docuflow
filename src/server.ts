import { createApp } from "./app";

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => {
  console.log(`DocuFlow démarré sur http://localhost:${port}`);
  console.log(`Page de démo : http://localhost:${port}/?user=sarah`);
});
