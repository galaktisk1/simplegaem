class GameSession {
    // for game specific state, reset on new game/session start
    static gold = 0
    static playerinventory = []
    static equippedWeapon = null
    static playerhealth
    static playermaxhealth
    static playerattributes = null
    static floor = 0
    static seed = "demoreel"
    static seedD = GameSession.seed + ":dungeon"
    static seedL = GameSession.seed + ":loot"
    static seedE = GameSession.seed + ":enemies"
    static randomD = new Seed(GameSession.seedD)
    static randomL = new Seed(GameSession.seedL)
    static randomE = new Seed(GameSession.seedE)

    // reseed every floor
    static seedForFloor(floor = GameSession.floor) {
        GameSession.randomD = new Seed(`${GameSession.seed}:dungeon:${floor}`)
        GameSession.randomL = new Seed(`${GameSession.seed}:loot:${floor}`)
        GameSession.randomE = new Seed(`${GameSession.seed}:enemies:${floor}`)
    }
}