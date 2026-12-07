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
}