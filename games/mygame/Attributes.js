class Attributes extends Component {
    currentExperience = 0
    bonusPoints = 0
    /** @type {{ experienceStart: number, healthDie: number, spellPoints: number, spellPointsMultiplier: number, baseAttributes: { STR: number, INT: number, WIL: number, AGI: number, SPD: number, END: number, PER: number, LUC: number } } | null} */
    characterClass = null
    // all attributes are initialized to 50 by default
    // OpenTESArena src/Stats/PrimaryAttribute.h
    strength = 50
    intelligence = 50
    willpower = 50
    agility = 50
    speed = 50
    endurance = 50
    personality = 50
    luck = 50

    level = 1
    levelsXp = [] // array to store experience required for each level

    currentFatigue = 0
    currentSpellPoints = 0

    static NAMES = ["strength", "intelligence", "willpower", "agility", "speed", "endurance", "personality", "luck"]

    awake() {
        this.refreshExperienceTable()
    }

    refreshExperienceTable() {
        this.levelsXp = []
        if (!this.characterClass) return

        let xp = this.characterClass.experienceStart
        this.levelsXp = [xp]

        for (let level = 3; level <= 20; level++) {
            xp = Math.floor(xp * (level <= 9 ? 1.875 : 1.5))
            this.levelsXp.push(xp)
        }
    }

    rollCharacter() {
        if (!this.characterClass) return

        const base = this.characterClass.baseAttributes
        this.strength = base.STR + 1 + GameSession.randomE.nextInt(20)
        this.intelligence = base.INT + 1 + GameSession.randomE.nextInt(20)
        this.willpower = base.WIL + 1 + GameSession.randomE.nextInt(20)
        this.agility = base.AGI + 1 + GameSession.randomE.nextInt(20)
        this.speed = base.SPD + 1 + GameSession.randomE.nextInt(20)
        this.endurance = base.END + 1 + GameSession.randomE.nextInt(20)
        this.personality = base.PER + 1 + GameSession.randomE.nextInt(20)
        this.luck = base.LUC + 1 + GameSession.randomE.nextInt(20)

        this.currentFatigue = this.maxFatigue
        this.currentSpellPoints = this.maxSpellPoints

        for (let die = 0; die < 4; die++) {
            this.bonusPoints += 1 + GameSession.randomE.nextInt(6)
        }

        const health = this.gameObject.getComponent(Health)
        if (health) {
            health.maxHealth = 25 + 1 + GameSession.randomE.nextInt(this.characterClass.healthDie) + this.bonusToHealth
        }
    }

    // returns a plain object containing the current state of this component
    save() {
        const data = {
            characterClass: this.characterClass,
            level: this.level,
            currentExperience: this.currentExperience,
            bonusPoints: this.bonusPoints,
            currentFatigue: this.currentFatigue,
            currentSpellPoints: this.currentSpellPoints
        }
        for (const name of Attributes.NAMES) {
            data[name] = this[name]
        }
        return data
    }

    // loads the state of this component from a plain object
    // this is just Object.assign(this, data), the same thing addComponent does.
    load(data) {
        Object.assign(this, data)
        this.refreshExperienceTable()
    }


    // adds experience and handles leveling up
    addExperience(amount) {
        this.currentExperience += amount
        this.levelUp()
    }

    levelUp() {
        // you need a class to level
        if (!this.characterClass) return
        // remember starting level to check if we leveled up
        const startLevel = this.level
        while (this.level <= this.levelsXp.length && this.currentExperience >= this.levelsXp[this.level - 1]) {
            this.level++
            this.bonusPoints += 3 + GameSession.randomE.nextInt(4)

            const health = this.gameObject.getComponent(Health)
            if (health) {
                health.maxHealth += 1 + GameSession.randomE.nextInt(this.characterClass.healthDie) + this.bonusToHealth
            }
        }
        if (this.level > startLevel) {
            this.gameObject.sendMessage("onLevelUp", [])
        }
    }

    // on death/destruction of the owner of this component, give experience to the target
    giveExperience(target) {
        const experienceComponent = target.getComponent(Attributes)
        if (experienceComponent) {
            experienceComponent.addExperience(this.currentExperience)
        }
    }
    // if something caused this target to lose experience, remove it from the current experience, but do not affect the level or experience to next level
    removeExperience(amount) {
        this.currentExperience -= amount
        if (this.currentExperience < 0) this.currentExperience = 0
    }

    get experienceIntoLevel() {
        if (this.level <= 1) return this.currentExperience
        return this.currentExperience - this.levelsXp[this.level - 2]
    }

    get experienceForLevel() {
        if (this.level <= 1) return this.levelsXp[0]
        return this.levelsXp[this.level - 1] - this.levelsXp[this.level - 2]
    }

    // all below comes from OpenTESArena src/Stats/ArenaStatUtils.h and src/Player/ArenaPlayerUtils.h

    static scale100To256(value) {
        return Math.floor(value * 256 / 100)
    }

    static scale256To100(value) {
        return Math.round(value * 100 / 256)
    }

    get bonusToHit() {
        if (this.agility <= 45) return -1
        return Math.trunc((this.agility - 50) / 5)
    }

    get bonusToDefend() {
        return this.bonusToHit
    }

    get bonusDamage() {
        if (this.strength <= 43) return 0
        return Math.trunc((this.strength - 48) / 5)
    }

    get bonusToHealth() {
        if (this.endurance <= 50) return 0
        const end256 = Attributes.scale100To256(this.endurance)
        return Attributes.scale256To100(Math.trunc((end256 - 128 + 12) / 25))
    }

    get healMod() {
        return this.bonusToHealth
    }

    get attackBonus() {
        const agi256 = Attributes.scale100To256(this.agility)
        return agi256 - 128
    }

    get luckBonus() {
        const luc256 = Attributes.scale100To256(this.luck)
        return Math.trunc((luc256 - 116) / 25) * 2
    }

    get magicDefense() {
        if (this.willpower <= 38) return -2
        if (this.willpower <= 41) return -1
        if (this.willpower <= 46) return 0
        return Math.trunc((this.willpower - 46) / 9)
    }

    get charisma() {
        // OTA: same progression as bonusToHit, using personality
        if (this.personality <= 45) return -1
        if (this.personality <= 46) return 0
        return Math.trunc((this.personality - 50) / 5)
    }

    get maxKilos() {
        return this.strength * 2
    }

    get baseSpeed() {
        return Math.floor(Attributes.scale100To256(this.speed) * 20 / 256) + 20
    }

    get maxFatigue() {
        return this.strength + this.endurance
    }

    get maxSpellPoints() {
        const mult = this.characterClass?.spellPointsMultiplier ?? 0
        return Math.floor(this.intelligence * mult)
    }

    restHour() { // OpenTESArena Player::applyRestHealing
        const healMod = this.bonusToHealth
        const health = this.gameObject.getComponent(Health)
        if (health) {
            health.currentHealth += Math.max(1, Math.floor(health.maxHealth * (healMod * 5 + 60) / 1000))
        }

        this.currentFatigue = Math.min(
            this.maxFatigue,
            this.currentFatigue + this.maxFatigue * (healMod * 5 + 70) / 1000)

        this.currentSpellPoints = Math.min(
            this.maxSpellPoints,
            this.currentSpellPoints + Math.floor(this.maxSpellPoints / 8))
    }
    get isFullyRested() {
        const health = this.gameObject.getComponent(Health)
        return health.currentHealth == health.maxHealth
            && Math.abs(this.currentFatigue - this.maxFatigue) <= 1
            && Math.abs(this.currentSpellPoints - this.maxSpellPoints) <= 1
    }
}