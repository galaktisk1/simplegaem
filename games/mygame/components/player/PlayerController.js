class PlayerController extends Component {
    baseMoveSpeed = 4 * 60
    /** @type {PlayerAction | null} */
    action = null
    actionTimer = 0
    actionSwapCap = 5
    swingStart = 0
    swingEnd = 0

    safeRestDistance = 700 // example value, adjust as needed

    fatigueLossPerMinute = 0.067 // OpenTESArena tickPlayerStamina


    unarmedWeapon = {
        name: "fists",
        damageMin: 1,
        damageMax: 2,
        hitBonus: 0,
    }

    get weapon() {
        return this.inventory?.equippedWeapon?.itemDef ?? this.unarmedWeapon
    }

    awake() {
        // declare components and references ill need later
        this.player = this.gameObject
        this.movement = this.gameObject.getComponent(MovementComponent)
        this.health = this.gameObject.getComponent(Health)
        this.attributes = this.gameObject.getComponent(Attributes)
        this.inventory = this.gameObject.getComponent(Inventory)
        this.input = this.gameObject.getComponent(PlayerInput)
    }

    start() {
        this.msgmanager = GameObject.find("MessageManager").getComponent(MessageManager)
        this.cameraFollow = Camera.main.gameObject.addComponent(CameraFollow)
        this.cameraFollow.init(this.player)

        // health and inv global set up
        this.inventory.inventory = GameSession.playerinventory

        this.inventory.equippedWeapon =
            this.inventory.getInventory().includes(GameSession.equippedWeapon)
                ? GameSession.equippedWeapon
                : null

        instantiate(new LanternGameObject(), Vector2.left.scaled(62))

        const facingIndicator = instantiate(new FacingIndicatorGameObject(), Vector2.up.scaled(90))
        facingIndicator.transform.setParent(this.player.transform)

        this.actions = {
            move: new MoveAction(this),
            attack: new AttackAction(this),
            cast: new CastAction(this),
            rest: new RestAction(this),
        }
        this.setAction("move")
    }

    update() {
        if (Time.timeScale === 0) {
            // only tick update for the cast action when time is paused
            if (this.action == this.actions.cast) this.action.update()
            return
        }
        const aimpoint = this.input.aimPoint
        // rotate player to face mouse
        if (aimpoint) {
            this.player.transform.lookAt(aimpoint)
        }
        this.actionTimer += Time.deltaTime
        for (let i = 0; i < this.actionSwapCap && this.action; i++) {
            if (this.action.update() !== true) break
        }

        if (this.action?.drainsFatigue) {
            const fatigueDrain = GameClock.minutesPassed * this.fatigueLossPerMinute
            this.attributes.currentFatigue = Math.max(0, this.attributes.currentFatigue - fatigueDrain)
        }


        // below is for the action state machine i will be building,
        // use E to enter inspect mode
        // use F to enter attack mode
        // and more later, T was an idea for "tresspass" for sneak attacks, lockpick,so on
        if (Input.getKey("KeyE")) {
            // make a ui element in the top left that says the mode,

            // alter allowed key inputs based on the current mode
        }
        if (Input.getKey("KeyF")) {
            // follow the same method as above for attack mode
        }
        if (Input.getKey("KeyT")) {
            // follow the same method as above for trespass mode
        }


        if (this.input.interactPressed) {
            // interact button pressed, this is available in any mode
            // its just for like interacting with merchants, keys, itembags, so on

        }
    }
    fists = [new Vector2(-44, -84), new Vector2(20, -84)]

    draw(ctx) {

        const type = this.weapon.type?.name
        const isShort = ["dagger", "shortsword", "wakizashi"].includes(type)
        const isLong = ["broadsword", "saber", "katana", "longsword"].includes(type)
        const isMace = type === "mace"

        // draw fists if the player is unarmed
        if (this.weapon?.name == "fists") {
            ctx.fillStyle = "#d6a57a"
            for (const fist of this.fists) {
                ctx.fillRect(fist.x, fist.y, 24, 32)
            }
            return
        }

        if (!isShort && !isLong && !isMace) return

        const length = isShort ? 35 : isLong ? 65 : 45
        const width = 10

        ctx.save()


        const attack = this.actions?.attack
        const attacking = attack && this.action === attack
        const progress = attacking
            ? Math.min(1, this.actionTimer / attack.swingTime)
            : 0
        if (attacking) {
            const forward = -Math.PI / 2
            ctx.rotate(attack.swingStart + progress * (attack.swingEnd - attack.swingStart) - forward)
        }

        ctx.translate(0, -65)

        ctx.fillStyle = "#5c5c5c"
        ctx.beginPath()
        ctx.moveTo(-width / 2, 0)
        ctx.lineTo(-width / 2, -length)
        ctx.lineTo(0, -length - 10)
        ctx.lineTo(width / 2, -length)
        ctx.lineTo(width / 2, 0)
        ctx.closePath()
        ctx.fill()

        if (isMace) {
            ctx.fillRect(-12, -length - 15, 24, 24)
        }

        ctx.restore()
    }

    // sets the current action for the player, exiting the previous one if necessary
    // this is an action state machine like Super Mario 64 has for mario's separate actions (walking, jumping, attacking, etc.)
    setAction(name, arg) {
        // exit the current action if there is one
        if (this.action) {
            this.action.exit()
        }
        this.actionTimer = 0
        // set the new action based on the name
        // @ts-ignore
        this.action = this.actions[name]
        // if the action exists, call its enter method
        if (this.action) {
            this.action.enter(arg)
        }
        return true
    }

    move(multiplier = 1) {
        const speed = this.baseMoveSpeed * this.attributes.baseSpeed / 30
        this.movement.velocity = this.input.move.scaled(speed * multiplier)
    }


    onDestroy() {
        if (this.health.currentHealth <= 0) {
            const message = this.msgmanager.showMessage(`You have died!`, 6)
            const textLabel = message.gameObject.getComponent(TextLabel)
            textLabel.fillStyle = "red"
            message.gameObject.transform.scale = new Vector2(5, 5)

            // this is wrong because i stop all coroutines on gameobject destroy
            // just demonstrating the idea of where i want restarting the game to theoretically happen
            // in reality just when the player doesnt exist
            // this.startCoroutine(this.restartGame())
        }
    }

    onLevelUp() {
        const screen = GameObject.find("StatsScreen")
        if (screen) return
        SceneManager.currentScene.instantiate(new StatsScreenGameObject()).getComponent(CharacterCreatorUI).init(
            this.player.getComponent(Attributes),
            this.player.getComponent(Health),
            "levelUp"
        )
    }

    // very bad coroutine cause itll do nothing due to being wiped on gameobject destroy
    * restartGame() {
        yield new WaitForSeconds(1)
        this.health.currentHealth = GameSession.playermaxhealth ?? 100
    }
}
