class DebugCheats extends Component {
    // where debug inputs will live
    awake() {
        this.player = this.gameObject
        this.health = this.player.getComponent(Health)
    }


    update() {
        if (!this.player) return

        if (Input.getKeyDown("KeyB")) {
            // die button
            this.health.currentHealth = 0
        }
        if (Input.getKeyDown("KeyL")) {
            DebugCheats.spawnEnemy("rat")
        }

        if (Input.getKeyDown("Digit0")) {
            Debug.enabled = !Debug.enabled
        }
    }

    static spawnEnemy(name) {
        const def = EnemyDefinitions[name]
        const player = GameObject.find("Player")
        if (!def || !player) return

        const pos = player.transform.position.plus(new Vector2(100, 0))
        const enemy = SceneManager.currentScene.instantiate(
            new EnemyGameObject(), pos
        )
        enemy.getComponent(EnemyController).init(def)
        return enemy
    }

    static giveRandomWeapon() {
        GameObject.find("Player").getComponent(Inventory).addItem({
            itemDef: generateWeapon(),
            amount: 1,
        })
    }

    static getPlacedRooms() {
        return GameObject.find("DungeonBuilder")
            ?.getComponent(DungeonPopulatorComponent)
            ?.placed
    }

    static rooms() {
        const placed = this.getPlacedRooms()
        if (!placed) return

        console.table(placed.map(room => ({
            template: room.template,
            gridOrigin: room.gridOrigin,
            depth: room.depth,
            parent: room.parent,
            connector: room.isConnector ?? room.connector,
        })))
    }
}
