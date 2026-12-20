let epoch = 0;

export function currentSession(): number {
    return epoch;
}

export function startNewSession() {
    epoch++;
}
