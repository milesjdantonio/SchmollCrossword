// Campaign boss solve-time phase multipliers. Special fights are leaderboard-sensitive
// and must never inherit campaign world pacing, even when their theme is a campaign boss.
export function startBossPace() {
    const VOID_PHASE_ONE = 1.4474;
    const ORIGINAL_PHASE_ACCELERATION = 0.94;

    function factor(world, phase = 1, specialFight = false) {
        if (specialFight) return 1;
        const acceleration = Math.pow(ORIGINAL_PHASE_ACCELERATION, Math.max(0, phase - 1));
        return (world === "space" ? VOID_PHASE_ONE : 1) * acceleration;
    }

    return { factor };
}
