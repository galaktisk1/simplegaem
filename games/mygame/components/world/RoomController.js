class RoomController extends Component {
    start() {
        Camera.main.backgroundColor = "black"
        if (SceneManager.currentScene instanceof Room1) {
            
            // OpenTESArena: srand(newSeed + floor)
            GameSession.seedForFloor(GameSession.floor)

            this.dungeonB = GameObject.find("DungeonBuilder")
            this.dungeonBuilder = this.dungeonB.getComponent(DungeonBuilderComponent)
            this.dungeonPopulator = this.dungeonB.getComponent(DungeonPopulatorComponent)
            this.dungeonBuilder.random = GameSession.randomD
            this.dungeonPopulator.random = GameSession.randomD

            let placed = this.dungeonBuilder.buildDungeon(new Vector2(0, 0))
            this.dungeonPopulator.populateDungeon(placed)
        }
        // if there is an exit
        this.exit = GameObject.find("Exit")?.getComponent(ExitComponent)
        SceneManager.loadScene(GenericRoom, true)
        if (this.dungeonPopulator) {
            const { x, y } = GameObject.find("Player").transform.position
            this.dungeonPopulator.entrancePosition = { x, y }
        }
    }

    update() {
        if (this.exit && this.exit.beenDoneExited) {
            SceneManager.nextScene = Room1
        }
    }
}
