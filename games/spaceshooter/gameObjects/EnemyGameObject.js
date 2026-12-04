class EnemyGameObject extends GameObject {
    constructor() {
        super("Enemy", ["Enemy"], "ships")
        this.addComponent(new MovementComponent())
        this.addComponent(new Collider())
        this.addComponent(new Polygon(), {
            fillStyle: "green", points: Assets.triangle,
        })
        this.transform.scale = new Vector2(20, 20)
        this.transform.rotation = Math.PI
        // this.addComponent(new EnemyController())
        const bT = new BehaviorTree()
        const moveSequence = new BT_Sequence([
            new BT_Move(-100, 2),
            new BT_Move(100, 2)
        ])

        const fireSequence = new BT_Sequence([
            new BT_Wait(0.5),
            new BT_Fire()
        ])
        bT.root = new BT_Parallel([moveSequence, fireSequence])


        this.addComponent(bT)


        this.addComponent(new Health())
    }
}
class BT_DoNothing extends BT_Node {
    update(gameObject) {
        return BehaviorTree.RUNNING
    }
    reset() {
    }
}

class BT_Fire extends BT_Node {
    update(gameObject) {
        const laser = instantiate(
            new LaserGameObject(),
            gameObject.transform.position.clone()
        )
        // fire forward
        laser.getComponent(ProjectileMovementComponent)
            .launch(gameObject.transform.up)
        laser.getComponent(LaserController).enabled = false
        return BehaviorTree.SUCCEEDED
    }
    reset() {
    }
}

class BT_Move  extends BT_Node {
    constructor(speed, duration) {
        super()
        this.speed = speed
        this.duration = duration
        this.reset()
    }

    reset() {
        this.startTime = Time.time
    }
    
    update(gameObject) {
        if (Time.time > this.startTime + this.duration) {
            return BehaviorTree.SUCCEEDED
        }
        gameObject.transform.position.x += this.speed * Time.deltaTime
        return BehaviorTree.RUNNING
    }
}