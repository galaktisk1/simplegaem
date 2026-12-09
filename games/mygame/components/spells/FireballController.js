class FireballController extends Component {
    lifetime = 1
    start() {
        this.startCoroutine(this.destroyAfterDelay())
    }
    update() {
        if (Time.timeScale === 0) return
        const spell = this.gameObject
        const spellPos = spell.transform.position

        const enemy = GameObject.findGameObjectsWithTag("Enemy")
        if (enemy.length > 0) {
            for (const e of enemy) {
                const enemypos = e.transform.position
                const distanceToEnemy = Vector2.distance(spellPos, enemypos)
                if (distanceToEnemy <= 20) {
                    const health = e.getComponent(Health)
                    const popupManager = GameObject.find("PopUpManager")
                        .getComponent(PopUpManager)

                    for (const effect of this.spell.effects) {
                        if (effect.type === "damage" && effect.attribute === "health") {
                            const damage = Spell.rollAmount(effect, this.casterLevel)
                            health.takeDamage(damage)
                            popupManager.showPopup(damage, e, "red")
                        }
                        
                        // more effects could be handled here
                    }

                    spell.destroy()
                    return
                }
            }
        }
    }

    init(spell, casterLevel) {
        this.spell = spell
        this.casterLevel = casterLevel
    }

    *destroyAfterDelay() {
        yield new WaitForSeconds(this.lifetime)
        this.gameObject.destroy()
    }
}