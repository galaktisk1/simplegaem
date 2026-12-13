class CharacterCreatorUI extends Component {
    attributes
    health
    mode = "create"
    sheetPage = 0
    // attr index → same y as that primary; col 0|1 = left/right derived pair
    static DERIVED = [
        { i: 0, col: 0, label: "Damage:", key: "bonusDamage", fmt: true },
        { i: 0, col: 1, label: "Max Kilos:", key: "maxKilos", fmt: false },
        { i: 1, col: 0, label: "Spell Pts:", key: "spellPts", fmt: false },
        { i: 2, col: 0, label: "Magic Def:", key: "magicDefense", fmt: true },
        { i: 3, col: 0, label: "To Hit:", key: "bonusToHit", fmt: true },
        { i: 3, col: 1, label: "To Defend:", key: "bonusToDefend", fmt: true },
        { i: 5, col: 0, label: "Health:", key: "bonusToHealth", fmt: true },
        { i: 5, col: 1, label: "Heal Mod:", key: "healMod", fmt: true },
        { i: 6, col: 0, label: "Charisma:", key: "charisma", fmt: true },
    ]

    start() {
        if (this.mode === "create")
            this.attributes.rollCharacter()
        if (this.mode === "levelUp") Time.timeScale = 0
        if (this.mode === "sheet") Time.timeScale = 0
        this.rolled = this.attributes.save()

        const gold = Color.from32(255, 200, 80)
        const white = Color.white


        this.panel = SceneManager.currentScene.instantiate(new UIPanelGameObject())
        const leftX = 24
        const attrValueX = 90
        const minusX = 130
        const plusX = 165
        const row0 = 160
        const attrStep = 28
        const styleATTR = { fontSize: 20, color: gold }
        const styleVALUE = { fontSize: 20, color: white }

        // get the attributes on screen with their buttons
        this.rows = Attributes.NAMES.map((name, i) => {
            // set up what a row looks like
            const row = {}
            const y = row0 + i * attrStep
            const abbr = name.slice(0, 3).replace(/^./, c => c.toUpperCase())
            row.text = this.buildText(abbr, Vector2.topLeft, new Vector2(leftX, y), {
                ...styleATTR
            })
            row.value = this.buildText("", Vector2.topLeft, new Vector2(attrValueX, y), {
                ...styleVALUE
            })
            if (this.mode !== "sheet") {
                row.minus = this.buildButton("-", Vector2.topLeft, new Vector2(minusX, y))
                row.plus = this.buildButton("+", Vector2.topLeft, new Vector2(plusX, y))
                // add listener to minus button
                // decrease the attribute
                row.minus.getComponent(UIButton).addListener(() => {
                    this.attributes[name]--
                    this.attributes.bonusPoints++
                })

                // add listener to plus button
                // increase the attribute
                row.plus.getComponent(UIButton).addListener(() => {
                    this.attributes[name]++
                    this.attributes.bonusPoints--
                })
            }
            return row
        })

        const dLabelX = [220, 360]
        const dValueX = [300, 440]
        const styleL = { fontSize: 16, color: gold }
        const styleV = { fontSize: 16, color: white }

        this.derivedRows = CharacterCreatorUI.DERIVED.map(({ i, col, label }) => {
            const y = row0 + i * attrStep + 8
            return {
                label: this.buildText(label, Vector2.topLeft, new Vector2(dLabelX[col], y), styleL),
                value: this.buildText("", Vector2.topLeft, new Vector2(dValueX[col], y), styleV),
            }
        })

        const bonusY = row0 + 8 * attrStep + 20
        this.pointsText = this.buildText("", Vector2.topLeft, new Vector2(leftX, bonusY), {
            ...styleATTR,
            fontSize: 20,
        })

        this.classText = this.buildText("", Vector2.topLeft, new Vector2(leftX, 24), {
            fontSize: 20,
        })
        
        if (this.mode === "create") {
            this.classUp = this.buildButton(
                "^", Vector2.topLeft, new Vector2(180, 20)
            )
            this.classDown = this.buildButton(
                "v", Vector2.topLeft, new Vector2(216, 20)
            )

            this.classUp.getComponent(UIButton)
                .addListener(() => this.cycleClass(-1))

            this.classDown.getComponent(UIButton)
                .addListener(() => this.cycleClass(1))
        }

        this.title = this.buildText(
            this.mode === "sheet" ? "Character Sheet" : this.mode === "levelUp" ? "Level Up!" : "Character Creator",
            Vector2.topLeft, new Vector2(leftX, 48),
            { fontSize: 16 }
        )

        // VITAL STATS ROWS
        this.vitalRows = []
        const vitalLabels = 4
        for (let i = 0; i < vitalLabels; i++) {
            this.vitalRows.push(
                this.buildText("", Vector2.bottomLeft, new Vector2(leftX, -100 + i * 22), {
                    fontSize: 16,
                })
            )
        }

        // HINT TEXT
        // text that tells you what to do
        this.hint = this.buildText(
            this.mode === "levelUp"
                ? "Press Enter once all bonus points are spent"
                : "Enter when bonus is 0 — R to reroll",
            Vector2.bottomRight, new Vector2(-leftX, -20),
            { fontSize: 14, horizontal: "right" }
        )

        // CHARACTER SHEET MODE

        if (this.mode === "sheet") {
            this.doneBtn = this.buildButton("Done", Vector2.bottomLeft, new Vector2(24, -20))
            this.nextBtn = this.buildButton("Next Page", Vector2.bottomRight, new Vector2(-24, -20))
            this.doneBtn.getComponent(UIButton).addListener(() => this.closeSheet())
            this.nextBtn.getComponent(UIButton).addListener(() => this.nextSheetPage())
            this.nextBtn.transform.sizeDelta = new Vector2(120, 40)
        }

        // BUILD INVENTORY 
        this.buildInventory()
        this.toggleVisuals(this.sheetPage === 0)
    }

    toggleVisuals(showStats) {
        this.rows.forEach((row) => {
            row.text.getComponent(UIText).enabled = showStats
            row.value.getComponent(UIText).enabled = showStats
        })

        this.refreshInventory()

        this.derivedRows.forEach((row) => {
            row.label.getComponent(UIText).enabled = showStats
            row.value.getComponent(UIText).enabled = showStats
        })

        this.pointsText.getComponent(UIText).enabled = showStats

        this.vitalRows.forEach((row) => {
            row.getComponent(UIText).enabled = showStats
        })

        if (this.mode === "sheet") {
            this.title.getComponent(UIText).text =
                showStats ? "Character Sheet" : "Inventory"

            this.hint.getComponent(UIText).enabled = false
        }
    }

    nextSheetPage() {
        this.sheetPage = this.sheetPage === 0 ? 1 : 0
        const showStats = this.sheetPage === 0
        this.nextBtn.getComponent(UIText).text = this.sheetPage === 0 ? "Next Page" : "Prev Page"


        this.toggleVisuals(showStats)
    }

    closeSheet() {
        this.panel.destroy()
        this.gameObject.destroy()
        Time.timeScale = 1
    }

    canIncrease(name) {
        return this.attributes.bonusPoints > 0 && this.attributes[name] < 100
    }

    canDecrease(name) {
        return this.attributes[name] > this.rolled[name]
    }

    init(attributes, health, mode) {
        this.attributes = attributes
        this.health = health
        this.mode = mode
    }

    // make each text object and return it
    // text: the text to display
    // anchor: the anchor point for the text
    // position: the anchored position relative to the anchor
    // textSettings: additional settings for the UIText component
    // returns: the created UITextGameObject
    buildText(text, anchor, position, textSettings = {}) {
        const textGO = SceneManager.currentScene.instantiate(new UITextGameObject())
        textGO.transform.setParent(this.panel.transform)
        const uiText = textGO.getComponent(UIText)
        // same way addComponent assigns properties
        Object.assign(uiText, { text, ...textSettings })

        const rect = textGO.getComponent(RectTransform)
        rect.setPivotAndAnchors(anchor)
        rect.anchoredPosition = position
        return textGO
    }

    // make a button and return it
    // label: the text to display on the button
    // anchor: the anchor point for the button
    // position: the anchored position relative to the anchor
    // returns: the created UIButtonGameObject
    buildButton(label, anchor, position) {
        const buttonGO = SceneManager.currentScene.instantiate(new UIButtonGameObject())
        buttonGO.transform.setParent(this.panel.transform)
        const uiText = buttonGO.getComponent(UIText)
        uiText.text = label

        const rect = buttonGO.getComponent(RectTransform)
        rect.setPivotAndAnchors(anchor)
        rect.anchoredPosition = position
        return buttonGO
    }

    buildInventory() {
        this.inventoryRows = []
        if (this.mode !== "sheet") return

        this.inventory = this.attributes.gameObject.getComponent(Inventory)
        this.inventoryScroll = 0
        this.selectedItem = null

        for (let i = 0; i < 8; i++) {
            const go = this.buildButton(
                "", Vector2.topLeft, new Vector2(24, 100 + i * 28)
            )
            go.getComponent(RectTransform).sizeDelta = new Vector2(280, 24)
            go.getComponent(UIText).fontSize = 16

            const row = { gameObject: go, item: null }

            go.getComponent(UIButton).addListener(() => {
                if (!row.item) return

                const def = row.item.itemDef
                if (def.damageMin == null || def.damageMax == null) return

                this.inventory.equippedWeapon =
                    this.inventory.equippedWeapon === row.item
                        ? null
                        : row.item

                this.refreshInventory()
            })

            go.getComponent(UIButton).addRightListener(() => {
                if (!row.item) return

                this.selectedItem = row.item
                this.refreshInventory()
            })

            this.inventoryRows.push(row)
        }

        // build inventory scroll buttons
        this.inventoryUp = this.buildButton(
            "Up", Vector2.topLeft, new Vector2(24, 332)
        )
        this.inventoryDown = this.buildButton(
            "Down", Vector2.topLeft, new Vector2(104, 332)
        )

        // set size for inventory scroll buttons
        for (const go of [this.inventoryUp, this.inventoryDown]) {
            go.getComponent(RectTransform).sizeDelta = new Vector2(72, 28)
        }

        // scroll inventory up
        this.inventoryUp.getComponent(UIButton).addListener(() => {
            this.inventoryScroll--
            this.refreshInventory()
        })

        // scroll inventory down
        this.inventoryDown.getComponent(UIButton).addListener(() => {
            this.inventoryScroll++
            this.refreshInventory()
        })

        // setup item detail rows
        this.itemDetailRows = [0, 1, 2].map(i =>
            this.buildText(
                "",
                Vector2.topLeft,
                new Vector2(24, 380 + i * 24),
                { fontSize: 16, color: Color.white }
            )
        )

        this.refreshInventory()
    }


    refreshInventory() {
        if (this.mode !== "sheet") return

        const items = (this.inventory?.getInventory() ?? [])
            .filter(item => item.itemDef?.id !== "gold")
        const maxScroll = Math.max(0, items.length - this.inventoryRows.length)
        this.inventoryScroll = Math.max(
            0, Math.min(this.inventoryScroll, maxScroll)
        )

        if (!items.includes(this.selectedItem)) this.selectedItem = null

        const visible = this.sheetPage === 1

        const setVisible = (go, show) => {
            go.getComponent(UIText).enabled = show
            go.getComponent(UIImage).enabled = show

            const button = go.getComponent(UIButton)
            button.enabled = show
            if (!show) button.isPressed = false
            if (!show) button.isRightPressed = false
        }

        this.inventoryRows.forEach((row, i) => {
            row.item = items[this.inventoryScroll + i] ?? null
            const go = row.gameObject
            setVisible(go, visible && row.item !== null)

            if (!row.item) return

            const { itemDef, amount } = row.item
            go.getComponent(UIText).text =
                amount > 1 ? `${itemDef.name} x${amount}` : itemDef.name

            go.getComponent(UIImage).color = Color.from32(40, 40, 40)

            go.getComponent(UIText).color =
                row.item === this.inventory.equippedWeapon
                    ? Color.yellow
                    : Color.white
        })

        setVisible(this.inventoryUp, visible)
        setVisible(this.inventoryDown, visible)
        
        // cant scroll up if at the top, cant scroll down if at the bottom
        this.inventoryUp.getComponent(UIButton).interactable =
            this.inventoryScroll > 0
        this.inventoryDown.getComponent(UIButton).interactable =
            this.inventoryScroll < maxScroll
        
        
        // show item details in the item detail rows 
        const def = this.selectedItem?.itemDef
        const isWeapon = def?.damageMin != null && def?.damageMax != null
        const hitBonus = def?.hitBonus ?? 0

        const details = [
            def?.name ?? "Right-click an item to inspect",
            isWeapon ? `Damage: ${def.damageMin}–${def.damageMax}` : "",
            isWeapon
                ? `To hit: ${hitBonus >= 0 ? "+" : ""}${hitBonus}`
                : "",
        ]

        this.itemDetailRows.forEach((go, i) => {
            const text = go.getComponent(UIText)
            text.text = details[i]
            text.enabled = visible
        })
    }

    cycleClass(direction) {
        if (this.mode !== "create") return

        const classes = [
            ClassDefinitions.warrior,
            ClassDefinitions.mage,
            ClassDefinitions.thief,
        ]

        const current = classes.indexOf(this.attributes.characterClass)
        const next = (current + direction + classes.length) % classes.length

        this.attributes.characterClass = classes[next]
        this.attributes.refreshExperienceTable()
        this.attributes.bonusPoints = 0
        this.attributes.rollCharacter()
        this.rolled = this.attributes.save()
    }


    update() {
        // update values
        const a = this.attributes
        this.pointsText.getComponent(UIText).text = `BONUS PTS: ${a.bonusPoints}`
        this.classText.getComponent(UIText).text =
            `${a.characterClass.name}`  // later: name / race / class

        const vitals = [
            `Health: ${this.health.currentHealth}/${this.health.maxHealth}`,
            `Fatigue: ${Math.floor(a.currentFatigue)}/${a.maxFatigue}`,
            `Gold: ${GameSession.gold ?? 0}`,
            `Experience: ${a.currentExperience}`,
            `Level: ${a.level}`,
        ]

        this.vitalRows.forEach((go, i) => {
            go.getComponent(UIText).text = vitals[i]
        })

        /** @param {number} n */
        const fmt = n => (n >= 0 ? `+${n}` : `${n}`)
        this.derivedRows.forEach((row, idx) => {
            const def = CharacterCreatorUI.DERIVED[idx]
            if (!def) return
            let text
            if (def.key === "spellPts")
                text = `${a.currentSpellPoints}/${a.maxSpellPoints}`
            else
                text = def.fmt ? fmt(a[def.key]) : `${a[def.key]}`
            row.value.getComponent(UIText).text = text
        })

        if (!this.rows) return

        // ATTRIBUTE ROWS
        this.rows.forEach(({ value, minus, plus }, i) => {
            const name = Attributes.NAMES[i]
            value.getComponent(UIText).text = this.attributes[name]
            if (minus) minus.getComponent(UIButton).interactable = this.canDecrease(name)
            if (plus) plus.getComponent(UIButton).interactable = this.canIncrease(name)
        })

        // REROLL FUNCTIONALITY
        if (this.mode === "create" && Input.getKeyDown("KeyR")) {
            // rollCharacter adds its 4d6 onto bonusPoint
            this.attributes.bonusPoints = 0
            this.attributes.rollCharacter()
            this.rolled = this.attributes.save()
        }

        // Arena makes you spend every point before starting
        if (Input.getKeyDown("Enter") && this.attributes.bonusPoints === 0) {
            if (this.mode === "create") {
                this.attributes.currentFatigue = this.attributes.maxFatigue
                this.attributes.currentSpellPoints = this.attributes.maxSpellPoints
                GameSession.playerattributes = this.attributes.save()
                GameSession.playermaxhealth = this.health.maxHealth
                GameSession.playerhealth = this.health.maxHealth
                SceneManager.loadScene(Room1)
            } else if (this.mode === "levelUp") {
                this.closeSheet()
            }
        }
    }


}
