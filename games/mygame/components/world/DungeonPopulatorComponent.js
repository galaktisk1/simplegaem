class DungeonPopulatorComponent extends Component {
    awake() {
        this.random = GameSession.randomD
    }

    populateDungeon(placed) {
        // store placed for later reference
        this.placed = placed
        this.exit = undefined
        
        // calculate deepest
        const deepest = placed
            .filter(p => !p.room.isConnector)
            .reduce((best, p) => p.depth > best.depth ? p : best)

        this.placeExit(placed, deepest)
        let gated = this.placeGate(placed, deepest)
        this.placeKey(placed, deepest, gated)

    }

    placeExit(placed, deepest) {
        // find where the deepest room was entered
        const entrance = deepest.connected[0]
        const entranceDoor = deepest.room.getDoorways()
            .find(d => d.gridPosition.x === entrance.x && d.gridPosition.y === entrance.y)
        if (!entranceDoor) return placed
        const entrancePos = deepest.origin.plus(entranceDoor.localPosition)

        // pick the floor cell furthest from that entrance
        const toWorld = c => deepest.room.cellToWorld(deepest.origin, c.position.x, c.position.y)
        const cell = deepest.room.getFloorCells().reduce((best, c) =>
            Vector2.distance(toWorld(c), entrancePos) > Vector2.distance(toWorld(best), entrancePos) ? c : best)

        // spawn the exit at the selected cell
        const exit = SceneManager.currentScene.instantiate(new ExitGameObject(), toWorld(cell), 0, new Vector2(70, 70))
        this.exit = { room: deepest, object: exit }
    }

    placeGate(placed, deepest) {
        // place the gate and make sure it is before the exit
        const route = this.pathToStart(deepest).filter(p => p.depth >= 2)
        const gated = route.length > 0
            ? route[this.random.nextInt(route.length)]
            : deepest
        this.gated = gated
        // placing that gate
        const doorway = gated.entryDoor
        const vertical = doorway.direction === "left" || doorway.direction === "right"
        const half = Room.tileSize / 2
        const rotation = vertical ? Math.PI / 2 : 0
        const hinge = vertical
            ? doorway.position.minus(new Vector2(0, half))
            : doorway.position.minus(new Vector2(half, 0))
        this.gate = SceneManager.currentScene.instantiate(new GateGameObject(), hinge, rotation)
        return gated
    }

    placeKey(placed, deepest, gated) {
        // now place the key before the gate
        const reachable = placed.filter(p => !this.isBehind(p, gated) && !p.room.isConnector)
        const away = reachable.filter(p => p.depth > 0)
        const choices = away.length > 0 ? away : reachable
        const keyRoom = choices[this.random.nextInt(choices.length)]
        const keyCells = keyRoom.room.getFloorCells()
        const keyCell = keyCells[this.random.nextInt(keyCells.length)]
        const keyPos = keyRoom.room.cellToWorld(keyRoom.origin, keyCell.position.x, keyCell.position.y)

        const key = SceneManager.currentScene.instantiate(new KeyGameObject(), keyPos.minus(new Vector2(20, 20)))
        this.key = { room: keyRoom, object: key }
    }




    isBehind(room, gatedRoom) {
        for (let r = room; r; r = r.parent) {
            if (r === gatedRoom) return true
        }
        return false
    }

    pathToStart(room) {
        const path = []
        for (let r = room; r; r = r.parent) path.push(r)
        return path
    }
}
