import { expect, test, type Page } from "@playwright/test";

const ADMIN_USERNAME = process.env.ADMIN_EMAIL ?? "admin@menu.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

// Helper para iniciar sesión como administrador desde la UI.
async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByRole("link", { name: "Administrar menú" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Usuario").fill(ADMIN_USERNAME);
  await page.getByLabel("Contraseña").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "+ Nuevo plato" })).toBeVisible();
}

test.describe("Menú de restaurante — flujos E2E", () => {
  test("sincroniza filtros y paginación en URL y soporta botón Atrás", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Carta de la Casa" })).toBeVisible();
    await expect(page.locator(".dish-card")).toHaveCount(6);

    // Ir a página 2 y verificar URL.
    await page.getByRole("button", { name: "Ir a la página 2" }).click();
    await expect(page).toHaveURL(/page=2/);

    // Filtrar por categoría reinicia a página 1 y actualiza URL.
    await page.getByRole("button", { name: "Cafetería" }).click();
    await expect(page).toHaveURL(/categoria=cafeteria/);
    await expect(page).not.toHaveURL(/page=2/);

    // El botón Atrás del navegador restaura la vista anterior.
    await page.goBack();
    await expect(page).toHaveURL(/page=2/);
  });

  test("muestra estado vacío cuando no hay coincidencias y permite limpiar filtros", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByLabel("Buscar plato").fill("plato-que-no-existe-xyz");

    await expect(page.getByRole("heading", { name: "No encontramos platos" })).toBeVisible();
    await page.getByRole("button", { name: "Limpiar filtros" }).first().click();

    await expect(page.locator(".dish-card").first()).toBeVisible();
  });

  test("permite login, validación Zod en modal, alta, edición y eliminación", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    const dishName = "Tarta E2E Playwright";
    const updatedName = "Tarta E2E Editada";

    // Abrir modal y probar validación Zod compartida enviando vacío.
    await page.getByRole("button", { name: "+ Nuevo plato" }).click();
    await page.getByRole("button", { name: "Crear plato" }).click();
    await expect(
      page.getByText("El nombre debe tener al menos 2 caracteres"),
    ).toBeVisible();

    // Crear plato válido.
    await page.getByLabel("Nombre").fill(dishName);
    await page
      .getByLabel("Descripción")
      .fill("Plato temporal creado por la suite E2E.");
    await page.getByLabel("Precio (ARS)").fill("8500");
    await page.getByLabel("Categoría", { exact: true }).selectOption("postres");
    await page.getByRole("button", { name: "Crear plato" }).click();

    await expect(page.getByRole("heading", { name: dishName })).toBeVisible();

    // Editar plato creado.
    const createdCard = page.locator(".dish-card", { hasText: dishName });
    await createdCard.getByRole("button", { name: "Editar" }).click();
    await page.getByLabel("Nombre").fill(updatedName);
    await page.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(page.getByRole("heading", { name: updatedName })).toBeVisible();

    // Eliminar plato para dejar SQLite en su estado original.
    page.once("dialog", (dialog) => dialog.accept());
    const editedCard = page.locator(".dish-card", { hasText: updatedName });
    await editedCard.getByRole("button", { name: "Eliminar" }).click();

    await expect(page.getByRole("heading", { name: updatedName })).toHaveCount(0);
  });

  test("hace rollback optimista y muestra aviso cuando ?fail=1 está activo", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/?fail=1");

    await expect(page.getByText("Modo prueba activo (?fail=1):")).toBeVisible();

    const firstSwitch = page.locator(".dish-card").first().getByRole("switch");
    const initialState = await firstSwitch.getAttribute("aria-checked");

    await firstSwitch.click();

    // Debe mostrarse el toast de error del servidor simulado.
    await expect(page.getByRole("alert")).toContainText("Error simulado");
    // Y el switch debe volver al estado original exacto.
    await expect(firstSwitch).toHaveAttribute("aria-checked", initialState ?? "true");
  });
});
