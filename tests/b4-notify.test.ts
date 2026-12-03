// ÉTAPE B4 — Un deuxième abonné : prévenir le salarié concerné
// Lancez : npm run test:b4

import { test } from "node:test";
import assert from "node:assert/strict";
import { NotifyConcernedEmployee } from "../src/application/NotifyConcernedEmployee";
import type { Document } from "../src/types";
import { FakeNotifier } from "./fakes";

const payslip: Document = {
  id: "d1", title: "Fiche de paie octobre", department: "hr", confidential: true, concernedEmployee: "hugo",
  mimeType: "application/pdf", size: 10, author: "payroll-software", uploadedAt: "2026-12-03T09:00:00Z", fileKey: "f1",
};

test("le salarié concerné reçoit un message qui cite le titre du document", async () => {
  const notifier = new FakeNotifier();
  await new NotifyConcernedEmployee({ notifier }).handle({ type: "DocumentUploaded", document: payslip, content: "" });
  assert.equal(notifier.sent.length, 1);
  assert.equal(notifier.sent[0].userId, "hugo");
  assert.match(notifier.sent[0].message, /Fiche de paie octobre/);
});

test("un document qui ne concerne personne n'envoie aucun message", async () => {
  const notifier = new FakeNotifier();
  const meetingNotes = { ...payslip, confidential: false, concernedEmployee: undefined };
  await new NotifyConcernedEmployee({ notifier }).handle({ type: "DocumentUploaded", document: meetingNotes, content: "" });
  assert.equal(notifier.sent.length, 0);
});
