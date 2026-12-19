import { api } from "@/services/http";
import { SyncBackup, SyncBackupDetails, SyncDevice, SyncDeviceCreated, SyncImportInput, SyncImportResult, SyncInbox, SyncMergeInput, SyncNetwork, SyncPackage, SyncPendingMerge } from "@/types/sync";

export const syncService = {
    async exportPackage(): Promise<SyncPackage> {
        const { data } = await api.get<SyncPackage>("/sync/export");
        return data;
    },

    async importPackage(input: SyncImportInput): Promise<SyncImportResult> {
        const { data } = await api.post<SyncImportResult>("/sync/import", input);
        return data;
    },

    async listBackups(): Promise<SyncBackup[]> {
        const { data } = await api.get<SyncBackup[]>("/sync/backups");
        return data;
    },

    async getBackup(id: number): Promise<SyncBackupDetails> {
        const { data } = await api.get<SyncBackupDetails>(`/sync/backups/${id}`);
        return data;
    },

    async restoreBackup(id: number): Promise<void> {
        await api.post(`/sync/backups/${id}/restore`);
    },

    async listDevices(): Promise<SyncDevice[]> {
        const { data } = await api.get<SyncDevice[]>("/sync/devices");
        return data;
    },

    async createDevice(name: string): Promise<SyncDeviceCreated> {
        const { data } = await api.post<SyncDeviceCreated>("/sync/devices", { name });
        return data;
    },

    async revokeDevice(id: number): Promise<void> {
        await api.delete(`/sync/devices/${id}`);
    },

    async network(): Promise<SyncNetwork> {
        const { data } = await api.get<SyncNetwork>("/sync/network");
        return data;
    },

    async pendingInbox(): Promise<SyncInbox | null> {
        const response = await api.get<SyncInbox | "">("/sync/inbox", { skipErrorToast: true });
        return response.status === 200 && response.data ? response.data : null;
    },

    async clearInbox(): Promise<void> {
        await api.delete("/sync/inbox", { skipErrorToast: true });
    },

    async merge(input: SyncMergeInput): Promise<SyncImportResult> {
        const { data } = await api.post<SyncImportResult>("/sync/merge", input);
        return data;
    },

    async pendingMerge(): Promise<SyncPendingMerge | null> {
        const response = await api.get<SyncPendingMerge | "">("/sync/merge", { skipErrorToast: true });
        return response.status === 200 && response.data ? response.data : null;
    },

    async clearPendingMerge(): Promise<void> {
        await api.delete("/sync/merge");
    }
};
