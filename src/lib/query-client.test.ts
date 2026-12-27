import { describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";

const handleApiError = vi.fn();

vi.mock("@/utils/error-handler", async (original) => ({
    ...(await original<typeof import("@/utils/error-handler")>()),
    handleApiError: (error: unknown) => handleApiError(error)
}));

const { fetchOr } = await import("@/lib/query-client");

const httpError = (status: number) =>
    new AxiosError("erro", String(status), undefined, undefined, {
        status,
        statusText: "",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {}
    });

describe("fetchOr", () => {
    it("devolve o valor da requisição", async () => {
        await expect(fetchOr([], async () => [1, 2])).resolves.toEqual([1, 2]);
    });

    it("troca 404 pelo valor padrão sem mostrar erro", async () => {
        handleApiError.mockClear();
        await expect(fetchOr([], () => Promise.reject(httpError(404)))).resolves.toEqual([]);
        expect(handleApiError).not.toHaveBeenCalled();
    });

    it("mostra e repassa os outros erros", async () => {
        handleApiError.mockClear();
        const error = httpError(500);
        await expect(fetchOr([], () => Promise.reject(error))).rejects.toBe(error);
        expect(handleApiError).toHaveBeenCalledWith(error);
    });

    it("não mostra erro de sessão expirada", async () => {
        handleApiError.mockClear();
        await expect(fetchOr([], () => Promise.reject(httpError(401)))).rejects.toBeInstanceOf(AxiosError);
        expect(handleApiError).not.toHaveBeenCalled();
    });
});
