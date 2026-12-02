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
        bT.root = new BT_Sequence([
            new BT_Move(100, 2),
            new BT_Move(-100, 2)
        ])
        

        this.addComponent(bT)


        this.addComponent(new Health())
    }
}
class BT_DoNothing {
    update(gameObject) {
        return BehaviorTree.RUNNING
    }
}

class BT_Fire {
    update(gameObject) {
        instantiate(new LaserGameObject(), gameObject.transform.position.clone())
        return BehaviorTree.SUCCEEDED
    }
}

class BT_Move {
    constructor(speed, duration) {
        this.speed = speed
        this.duration = duration
        this.startTime = Time.time
    }
    update(gameObject) {
        if (Time.time - this.startTime >= this.duration) {
            return BehaviorTree.SUCCEEDED
        }
        gameObject.transform.position.x += this.speed * Time.deltaTime
        return BehaviorTree.RUNNING
    }
}