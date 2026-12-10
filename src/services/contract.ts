import { api } from "@/services/http";
import {
    PjContractInputCreateDTO,
    ContractResponseDTO,
    PageResponse,
    CltContractRequest,
    DeletedDataAction,
    SaveContractRequest
} from "@/types/contract";

interface SaveOptions {
    deletedDataAction?: DeletedDataAction;
    skipErrorToast?: boolean;
}

const saveConfig = ({ deletedDataAction, skipErrorToast }: SaveOptions = {}) => ({
    params: deletedDataAction ? { deletedDataAction } : undefined,
    skipErrorToast
});

export const contractService = {
    createPj: async (data: PjContractInputCreateDTO, options?: SaveOptions): Promise<void> => {
        await api.post("/contracts/employment/pj", data, saveConfig(options));
    },

    createClt: async (data: CltContractRequest, options?: SaveOptions): Promise<void> => {
        await api.post("/contracts/employment/clt", data, saveConfig(options));
    },

    updatePj: async (id: number, data: PjContractInputCreateDTO, options?: SaveOptions): Promise<ContractResponseDTO> => {
        const { data: response } = await api.put<ContractResponseDTO>(`/contracts/employment/pj/${id}`, data, saveConfig(options));
        return response;
    },

    updateClt: async (id: number, data: CltContractRequest, options?: SaveOptions): Promise<ContractResponseDTO> => {
        const { data: response } = await api.put<ContractResponseDTO>(`/contracts/employment/clt/${id}`, data, saveConfig(options));
        return response;
    },

    save: async (request: SaveContractRequest, options?: SaveOptions): Promise<void> => {
        if (request.kind === "PJ") {
            if (request.id != null) await contractService.updatePj(request.id, request.body, options);
            else await contractService.createPj(request.body, options);
        } else {
            if (request.id != null) await contractService.updateClt(request.id, request.body, options);
            else await contractService.createClt(request.body, options);
        }
    },

    getById: async (id: number): Promise<ContractResponseDTO> => {
        const { data } = await api.get<ContractResponseDTO>(`/contracts/${id}`);
        return data;
    },

    remove: async (id: number): Promise<void> => {
        await api.delete(`/contracts/${id}`);
    },
};

export async function getContracts(page: number, size: number): Promise<PageResponse<ContractResponseDTO>> {
    const { data } = await api.get<PageResponse<ContractResponseDTO>>("/contracts", {
        params: { page, size }
    });
    return data;
}
