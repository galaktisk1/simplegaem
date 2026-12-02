class BehaviorTree extends Component {
    static STATUS = Object.freeze({
        RUNNING: 0,
        FAILED: 1,
        SUCCEEDED: 2
    })

    root

    update() {
        this.root.update(this.gameObject)
    }

}

class BT_Sequence {
    constructor(children = []) {
        this.children = children
        this.currentChild = 0
    }

    update(gameObject) {
        while (this.currentChild < this.children.length) {
            const child = this.children[this.currentChild]
            const status = child.update(gameObject)
            if (status !== BehaviorTree.STATUS.SUCCEEDED) {
                return status
            }
            this.currentChild++
        }
        return BehaviorTree.STATUS.SUCCEEDED
    }

    reset() {
        this.currentChild = 0
        for (const child of this.children) {
            child.reset?.()
        }
    }
}

class BT_Wait {
    constructor(duration) {
        this.duration = duration
        this.reset()
    }
    update(gameObject) {
        if (Time.time > this.startTime + this.duration) {
            return BehaviorTree.STATUS.SUCCEEDED
        }
        return BehaviorTree.STATUS.RUNNING
    }
    reset() {
        this.startTime = Time.time
    }
}

class BT_Parallel {
    constructor(children = []) {
        this.children = children
    }

    update(gameObject) {
        this.children.forEach(c => c.update(gameObject))
    }
    reset() {
        this.children.forEach(c => c.reset?.())
    }
}

class BT_Selector {
}