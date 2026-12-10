import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { SessionDetail } from "../../src/pages/workout/SessionDetail";
import { db, type Exercise, type WorkoutTemplate } from "../../src/lib/db";
import { hojeISO } from "../../src/lib/today-date";

const mk = (id: string, name: string): Exercise => ({
  id, name, category: "gluteo", equipment: ["peso-corporal"], difficulty: "iniciante",
  description: "x", commonMistakes: [], exposureLevel: 2,
});

const tpl: WorkoutTemplate = {
  id: "t-essencial", name: "Treino de teste", dayOfWeek: 1, durationMin: 40,
  exercises: [
    { exerciseId: "aq", sets: 1, repsTarget: "5", restSec: 0, block: "aquecimento" },
    { exerciseId: "maq1", sets: 1, repsTarget: "10", restSec: 0, block: "maquina", preparacao: true },
    { exerciseId: "maq2", sets: 1, repsTarget: "10", restSec: 0, block: "maquina" },
    { exerciseId: "solo1", sets: 1, repsTarget: "10", restSec: 0, block: "solo" },
    { exerciseId: "solo2", sets: 1, repsTarget: "10", restSec: 0, block: "solo" },
    { exerciseId: "along", sets: 1, repsTarget: "30s", restSec: 0, block: "alongamento" },
  ],
};

const PREP = /Antes: 2 séries de preparação/;

async function abrir() {
  render(
    <MemoryRouter initialEntries={["/treino/sessao/t-essencial"]}>
      <Routes><Route path="/treino/sessao/:templateId" element={<SessionDetail />} /></Routes>
    </MemoryRouter>,
  );
  await screen.findByText("Máquina 1");
}

beforeEach(async () => {
  await db.settings.clear();
  await db.workoutSessions.clear();
  await db.exercises.clear();
  await db.workoutTemplates.clear();
  await db.exercises.bulkPut([
    mk("aq", "Aquecimento X"), mk("maq1", "Máquina 1"), mk("maq2", "Máquina 2"),
    mk("solo1", "Solo 1"), mk("solo2", "Solo 2"), mk("along", "Alongamento X"),
  ]);
  await db.workoutTemplates.put(tpl);
});

describe("SessionDetail — preparação e Hoje só o essencial", () => {
  it("mostra a preparação só no item marcado", async () => {
    await abrir();
    expect(screen.getAllByText(PREP)).toHaveLength(1);
  });

  it("essencial liga e desliga a lista curta", async () => {
    await abrir();
    expect(screen.getByText("Solo 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Hoje só o essencial/ })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: /^Hoje só o essencial/ }));
    expect(screen.getByRole("button", { name: "Hoje só o essencial · ligado" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Aquecimento + os 2 primeiros exercícios. Conta como dia de treino.")).toBeInTheDocument();
    expect(screen.getByText("Aquecimento X")).toBeInTheDocument();
    expect(screen.getByText("Máquina 1")).toBeInTheDocument();
    expect(screen.getByText("Máquina 2")).toBeInTheDocument();
    expect(screen.queryByText("Solo 1")).toBeNull();
    expect(screen.queryByText("Alongamento X")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Hoje só o essencial/ }));
    expect(screen.getByText("Solo 2")).toBeInTheDocument();
  });

  it("essencial vale depois de começar pela área livre", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Começar pela área livre" }));
    fireEvent.click(screen.getByRole("button", { name: /^Hoje só o essencial/ }));
    expect(screen.getByText("Aquecimento X")).toBeInTheDocument();
    expect(screen.getByText("Solo 1")).toBeInTheDocument();
    expect(screen.getByText("Solo 2")).toBeInTheDocument();
    expect(screen.queryByText("Máquina 1")).toBeNull();
    expect(screen.queryByText(PREP)).toBeNull();
  });

  it("registrar 2 exercícios no essencial e finalizar grava 1 sessão de hoje", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: /^Hoje só o essencial/ }));
    for (let i = 0; i < 2; i++) {
      fireEvent.change(screen.getAllByPlaceholderText("reps")[0], { target: { value: "10" } });
      fireEvent.click(screen.getAllByRole("button", { name: "Salvar exercício" })[0]);
      await waitFor(async () => expect((await db.workoutSessions.toArray())[0]?.exercises.length).toBe(i + 1));
    }
    fireEvent.click(screen.getByRole("button", { name: /finalizar/i }));
    await waitFor(async () => {
      const rows = await db.workoutSessions.toArray();
      expect(rows).toHaveLength(1);
      expect(rows[0].date).toBe(hojeISO());
    });
  });

  it("exercício já registrado fora do essencial continua na sessão salva", async () => {
    await abrir();
    // Solo 1 fica fora do essencial: registra antes de ligar.
    const idx = 3; // aq, maq1, maq2, solo1 na ordem da tela
    fireEvent.change(screen.getAllByPlaceholderText("reps")[idx], { target: { value: "10" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Salvar exercício" })[idx]);
    await waitFor(async () => expect((await db.workoutSessions.toArray())[0]?.exercises.map((e) => e.exerciseId)).toEqual(["solo1"]));
    fireEvent.click(screen.getByRole("button", { name: /^Hoje só o essencial/ }));
    fireEvent.click(screen.getByRole("button", { name: /finalizar/i }));
    await waitFor(async () => {
      const rows = await db.workoutSessions.toArray();
      expect(rows).toHaveLength(1);
      expect(rows[0].exercises.map((e) => e.exerciseId)).toContain("solo1");
    });
  });
});
