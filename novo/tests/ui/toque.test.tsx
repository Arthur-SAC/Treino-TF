import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Toque } from "@/ui/Toque";

it("disabled: não responde ao toque e fica esmaecido", async () => {
  const onPress = vi.fn();
  render(<Toque onPress={onPress} disabled>Salvar</Toque>);
  const b = screen.getByRole("button", { name: "Salvar" });
  expect(b).toBeDisabled();
  expect(b).toHaveClass("disabled:opacity-60");
  await userEvent.click(b);
  expect(onPress).not.toHaveBeenCalled();
});
