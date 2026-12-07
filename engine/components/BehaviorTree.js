class BehaviorTree extends Component {

    static RUNNING = 0
    static FAILED = 1
    static SUCCEEDED = 2


    root

    update() {
        if (Time.timeScale === 0) return
        this.root.update(this.gameObject)
    }

}

// base class for all behavior tree nodes
class BT_Node {
    update(gameObject) { return BehaviorTree.SUCCEEDED }
    reset() { }
}
// task node that operates on a target
class BT_Task extends BT_Node {
    constructor(target) {
        super()
        // REQUIRE a target to be passed in
        if (!target) throw new Error("BT_Task requires a target")
        this.target = target
    }
}

class BT_Sequence extends BT_Node {
    constructor(children = []) {
        super()
        this.children = children
        this.currentChild = 0
    }

    update(gameObject) {
        // if no children -> return SUCCEEDED
        if (this.children.length === 0) {
            return BehaviorTree.SUCCEEDED
        }

        // run only children[currentChild]
        const status = this.children[this.currentChild].update(gameObject)

        // Running returns running immediately
        if (status === BehaviorTree.RUNNING) {
            return BehaviorTree.RUNNING
        }

        // Failed resets the sequence and returns FAILED
        if (status === BehaviorTree.FAILED) {
            this.reset()
            return BehaviorTree.FAILED
        }

        // Succeeded moves to the next child
        // if past the end of the children array, reset and return SUCCEEDED
        // else reset the new current child and return RUNNING
        if (status === BehaviorTree.SUCCEEDED) {
            this.currentChild++
            if (this.currentChild >= this.children.length) {
                this.reset()
                return BehaviorTree.SUCCEEDED
            }
            this.children[this.currentChild].reset?.()
            return BehaviorTree.RUNNING
        }

        // it shouldnt reach here, but if it does, return FAILED
        return BehaviorTree.FAILED

    }

    reset() {
        this.currentChild = 0
        for (const child of this.children) {
            child.reset?.()
        }
    }
}

class BT_Wait extends BT_Node {
    constructor(duration) {
        super()
        this.duration = duration
        this.reset()
    }
    update(gameObject) {
        if (Time.time > this.startTime + this.duration) {
            return BehaviorTree.SUCCEEDED
        }
        return BehaviorTree.RUNNING
    }
    reset() {
        this.startTime = Time.time
    }
}

class BT_Parallel extends BT_Node {
    constructor(children = []) {
        super()
        this.children = children
    }

    update(gameObject) {
        this.children.forEach(c => c.update(gameObject))
        return BehaviorTree.RUNNING
    }
    reset() {
        this.children.forEach(c => c.reset?.())
    }
}

class BT_Selector extends BT_Node {
    constructor(children = []) {
        super()
        this.children = children
    }

    update(gameObject) {
        for (const child of this.children) {
            const status = child.update(gameObject)
            if (status === BehaviorTree.RUNNING || status === BehaviorTree.SUCCEEDED) {
                return status
            }
        }

        return BehaviorTree.FAILED
    }

    reset() {
        this.currentChild = 0
        for (const child of this.children) {
            child.reset?.()
        }
    }
}

class BT_Decorator extends BT_Node {
    constructor(condition, child) {
        super()
        this.condition = condition
        this.child = child
    }

    update(gameObject) {
        if (!this.condition(gameObject)) return BehaviorTree.FAILED
        return this.child.update(gameObject)
    }
    reset() {
        this.child.reset?.()
    }
}