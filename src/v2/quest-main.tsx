import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import QuestApp from "./QuestApp";
import "../index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QuestApp />
  </StrictMode>,
);
