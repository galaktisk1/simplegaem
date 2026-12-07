class EnemyController extends Component {
    speed
    attackDistance = 135
    sightDistance = 700
    isAttacking = false
    canSeePlayer = false
    definition


    // like Unity's GetComponent<EnemyController>().Init(definition)
    init(definition) {
        this.definition = definition
        const go = this.gameObject
        go.name = definition.name
        go.transform.scale = definition.scale.clone()
        Object.assign(go.getComponent(Polygon), { fillStyle: definition.fillStyle, points: definition.points })

        const a = definition.attributes
        this.speed = a.SPD * 3
        Object.assign(go.getComponent(Attributes), {
            level: definition.level,
            strength: a.STR,
            intelligence: a.INT,
            willpower: a.WIL,
            agility: a.AGI,
            speed: a.SPD,
            endurance: a.END,
            personality: a.PER,
            luck: a.LUC,
        })
    }

    awake() {
        this.enemy = this.gameObject
        this.movement = this.gameObject.getComponent(MovementComponent)
        this.health = this.gameObject.getComponent(Health)
        this.attributes = this.gameObject.getComponent(Attributes)
    }

    start() {
        // children wait for start, scenes can instantiate enemies in their constructor before they are the current scene
        for (const childDefinition of this.definition.children ?? []) {
            const child = new GameObject(childDefinition.name, [], this.gameObject.layer)
            child.addComponent(new Polygon(), {
                fillStyle: childDefinition.fillStyle,
                points: childDefinition.points.map(point => point.clone()),
            })
            child.transform.setParent(this.transform)
            child.transform.rotation = childDefinition.rotation ?? 0
            instantiate(child, childDefinition.position.clone())
        }

        this.msgmanager = GameObject.find("MessageManager").getComponent(MessageManager)
        this.popupmanager = GameObject.find("PopUpManager").getComponent(PopUpManager)
        this.player = GameObject.find("Player")


        // BEHAVIOR TREE SETUP

        const bT = new BehaviorTree()

        bT.root = new BT_Selector([
            // #1 branch: check if the enemy is alerted
            new BT_Decorator(
                // CONDITION: get that the enemy is alerted
                (go) => go.getComponent(EnemyController).canSeePlayer,

                // CONDITION PASS: if alerted, perform the following parallel actions,
                // CONDITION FAIL: go back out
                new BT_Parallel([
                    // #1 action: face the player
                    new BT_FacePlayer(this.player),
                    // #2 action: decide whether to attack or chase the player
                    new BT_Selector([
                        new BT_Decorator(
                            // CONDITION: get that the enemy can attack the player
                            (go) => {
                                const ai = go.getComponent(EnemyController)

                                const d = Vector2.distance(
                                    go.transform.position,
                                    this.player.transform.position
                                )
                                return d <= ai.attackDistance
                            },
                            // CONDITION PASS: if the enemy can attack, perform the attack
                            // CONDITION FAIL: if the enemy cannot attack, try chase
                            new BT_Attack(this.player)
                        ),
                        // CONDITION FAIL: chase the player
                        new BT_Chase(this.player),
                    ]),
                ])
            ),
            // #2 branch, vv
            // CONDITION FAIL: if the enemy is not alerted, idle
            new BT_Idle(),
        ])

        this.gameObject.addComponent(bT)



        // roll the health value and set it
        const healthRange = this.definition.healthMax - this.definition.healthMin + 1
        const rolledHealth = GameSession.randomE.nextInt(healthRange) + this.definition.healthMin
        this.health.maxHealth = rolledHealth
        this.attributes.currentExperience = this.definition.experiencePerHealth * rolledHealth + this.definition.experienceBase
    }

    update() {
        if (Time.timeScale === 0) return
        const enemypos = this.enemy.transform.position
        if (!this.player || this.player.markForDestroy) {
            this.canSeePlayer = false
            return
        }
        const playerpos = this.player.transform.position

        // debug the sight line to the player
        Debug.drawLine(enemypos, playerpos, this.blocked ? "red" : "lime")

        const directionToPlayer = playerpos.minus(enemypos)
        const distanceToPlayer = directionToPlayer.magnitude

        if (distanceToPlayer <= this.sightDistance)
            this.blocked = Raycast.isBlocked(enemypos, playerpos)

        const canSee = distanceToPlayer <= this.sightDistance && !this.blocked
        this.canSeePlayer = canSee
    }

    static anyEnemiesNearby(position, radius) {
        for (const enemy of GameObject.findGameObjectsWithTag("Enemy")) {
            if (enemy.markForDestroy) continue
            // if the distance between the enemy and the position passed into here is less than the radius, return true
            if (Vector2.distance(enemy.transform.position, position) <= radius) return true
        }
        return false
    }

    onDestroy() {
        if (this.health.currentHealth > 0) return
        const drops = Loot.roll(this.definition.loot)
        if (drops.length === 0) return
        instantiate(new ItemBagGameObject(), this.transform.position.clone())
            .getComponent(ItemBagController).init(drops)
    }

    onMouseOver() {
        if (!Input.getMouseButtonDown(0) || this.gameObject.markForDestroy) return
        this.msgmanager.showMessage(`You see a ${this.definition.name}`, 3)
    }

    *attack(target) {
        // safe from attacking a destroyed or non-existent target
        if (!target || target.markForDestroy) {
            this.isAttacking = false
            return
        }
        const targetAttributes = target.getComponent(Attributes)
        // debug
        console.log(this.definition.name + " attacks", target.name)

        if (!Combat.rollToHit(this.attributes, targetAttributes)) {
            this.popupmanager.showPopup("Miss", target, "gray")
        } else {
            const damageRange = this.definition.damageMax - this.definition.damageMin + 1
            const damageRoll = GameSession.randomE.nextInt(damageRange) + this.definition.damageMin
            const health = target.getComponent(Health)
            health.takeDamage(damageRoll, this.gameObject, target)
            this.popupmanager.showPopup(damageRoll, target, "red")
        }
        // the cooldown runs whether it hit or missed
        yield new WaitForSeconds(1)
        this.isAttacking = false
    }
}

// BEHAVIOR TREE NODES BELOW
class BT_FacePlayer extends BT_Task {
    update(gameObject) {
        if (!this.target || this.target.markForDestroy) return BehaviorTree.FAILED
        gameObject.transform.lookAt(this.target.transform.worldPosition)
        return BehaviorTree.SUCCEEDED
    }
}

class BT_Attack extends BT_Task {
    update(gameObject) {

        if (!this.target || this.target.markForDestroy) return BehaviorTree.FAILED

        const ai = gameObject.getComponent(EnemyController)
        const movement = gameObject.getComponent(MovementComponent)
        if (!ai) return BehaviorTree.FAILED


        if (movement) {
            movement.velocity.x = 0
            movement.velocity.y = 0
        }

        if (ai.isAttacking) {
            return BehaviorTree.RUNNING
        }

        ai.isAttacking = true
        ai.startCoroutine(ai.attack(this.target))

        return BehaviorTree.RUNNING
    }
}

class BT_Chase extends BT_Task {
    update(gameObject) {
        if (!this.target || this.target.markForDestroy) return BehaviorTree.FAILED

        const ai = gameObject.getComponent(EnemyController)
        const movement = gameObject.getComponent(MovementComponent)

        if (!ai || !movement) return BehaviorTree.FAILED

        if (Vector2.distance(
            gameObject.transform.position,
            this.target.transform.worldPosition) <= ai.attackDistance) {
            // set velocity to 0 to stop movement
            movement.velocity.x = 0
            movement.velocity.y = 0
            return BehaviorTree.FAILED
        }

        // if time is running
        if (Time.deltaTime > 0) {
            movement.moveTowards(
                this.target.transform.worldPosition,
                ai.speed)
        }
        return BehaviorTree.RUNNING
    }
}

class BT_Idle extends BT_Node {
    update(gameObject) {
        const movement = gameObject.getComponent(MovementComponent)
        const ai = gameObject.getComponent(EnemyController)
        const velocity = movement.velocity
        // only zero velocity if the enemy is not alerted, 
        // so its outside of BT_Chase
        if (!ai.canSeePlayer) {
            velocity.x = 0
            velocity.y = 0
        }
        gameObject.transform.rotation = 0
        return BehaviorTree.RUNNING
    }
}


