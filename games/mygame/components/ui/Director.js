class Director extends Component {
    // manage things that generally need to be constant throughout the game, like restarting when the player is gone
    // this can hold making sure messages are restarted between scenes,
    // or anything else that needs to be consistent throughout the game
    // this could hold spawning enemies within the dungeon
    // essentially, this acts as a global manager for game-wide behaviors

    encounterChancePerMinute = 8 // exploring
    encounterChancePerHour = 25 // resting
    minEncounterDistance = 300
    maxEncounterDistance = 600


    start() {
        this.restarting = false
        this.player = GameObject.find("Player")
        if (!this.player) return
        this.playerHealth = this.player?.getComponent(Health)
        this.playerController = this.player?.getComponent(PlayerController)
    }

    update() {
        GameClock.tick(Time.deltaTime)

        // PLAYER DEATH CHECK
        if ((!this.player || this.player.markForDestroy) && !this.restarting) {
            this.restarting = true
            this.startCoroutine(this.restartGame())
        }

        // everything below assumes the player is alive
        if (!this.player || this.player.markForDestroy) return


        // ENEMY ENCOUNTER SPAWNING

        // is player resting?
        const isResting = this.playerController.action?.encountersHourly
        const rolls = isResting ? GameClock.hoursPassed : GameClock.minutesPassed
        const chance = this.getEncounterChance(isResting)

        this.doEncounter(rolls, chance)
    }

    doEncounter(rolls, chance) {
        if (EnemyController.anyEnemiesNearby(this.player.transform.position, this.playerController.safeRestDistance)) {
            return
        }
        for (let i = 0; i < rolls; i++) {
            if (GameSession.randomE.nextInt(100) < chance) {
                const spawned = this.spawnEncounter(this.pickEncounter())
                if (spawned > 0) break
            }
        }
    }

    getEncounterChance(isResting) {
        const depth = Math.max(0, GameSession.floor ?? 0)

        return isResting
            ? Math.min(30, 15 + depth * 3)
            : Math.min(12, 5 + Math.floor(depth * 1.5))
    }

    spawnEncounter(encounter) {
        // get candidates for rooms
        const placed = GameObject.find("DungeonBuilder")
            ?.getComponent(DungeonPopulatorComponent)
            ?.placed
        if (!placed) return 0
        const candidates = []
        for (const p of placed) {
            const cells = p.room.getFloorCells()
            for (const cell of cells) {
                const position = p.room.cellToWorld(p.origin, cell.position.x, cell.position.y)
                candidates.push(position)
            }
        }
        const playerPosition = this.player.transform.position
        const fair = candidates.filter(position => {
            const distance = Vector2.distance(position, playerPosition)
            return distance >= this.minEncounterDistance
                && distance <= this.maxEncounterDistance
        })
        if (fair.length == 0) return 0

        const { def: definition, count } = encounter
        let spawned = 0

        for (let i = 0; i < count && fair.length > 0; i++) {
            const index = GameSession.randomE.nextInt(fair.length)
            const spot = fair.splice(index, 1)[0]

            const enemy = SceneManager.currentScene.instantiate(
                new EnemyGameObject(), spot
            )
            enemy.getComponent(EnemyController).init(definition)
            spawned++
        }

        return spawned
    }

    

    pickEncounter() {
        const playerLevel = this.player.getComponent(Attributes)?.level ?? 1
        const floor = GameSession.floor ?? 0

        const target = Math.max(1, playerLevel + Math.floor(floor / 2))

        const pool = {}
        for (const [id, def] of Object.entries(EnemyDefinitions)) {
            // allow a little below/above target so early floors aren’t only rats forever
            if (def.level >= target - 1 && def.level <= target + 2) {
                pool[id] = def
            }
        }
        // fallback, if the pool got NOTHING, use all enemy definitions
        const table = Object.keys(pool).length ? pool : EnemyDefinitions
        const def = GameSession.randomE.nextWeighted(table)

        return {
            def,
            // rat test for multiple spawns
            count: def === EnemyDefinitions.rat ? 3 : 1,
        }
    }

    *restartGame() {
        yield new WaitForSeconds(5)
        // all behavior on restarting the game
        GameSession.playerhealth = undefined
        GameSession.floor = 0
        GameSession.playerattributes = null
        GameSession.playermaxhealth = undefined
        GameSession.equippedWeapon = null
        GameClock.totalSeconds = 8 * 60 * 60
        GameClock.speed = 1
        SceneManager.loadScene(CharacterCreator)
    }
}