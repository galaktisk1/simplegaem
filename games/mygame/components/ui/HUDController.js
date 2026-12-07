class HUDController extends Component {

    buildBar(color, position, size, fillMethod, getCurrent, getMax) {
        const background = new GameObject("Bar Background");
        background.layer = "UI";

        let rect = background.addComponent(new RectTransform())
        rect.setPivotAndAnchors(Vector2.bottomLeft)
        rect.sizeDelta = size
        rect.anchoredPosition = position

        background.addComponent(new UIImage(), {
            color: Color.from32(30, 30, 30)
        });

        const fill = new GameObject("Bar Fill");
        fill.layer = "UI";
        fill.addComponent(new RectTransform(), {
            anchorMin: new Vector2(0, 0),
            anchorMax: new Vector2(1, 1),
            sizeDelta: new Vector2(0, 0)
        });

        fill.transform.setParent(background.transform);

        const fillImage = fill.addComponent(new UIImage(), {
            color: color,
            fillMethod: fillMethod
        });

        // with new scene instatiation, just instantiate the parent, 
        // the child will be included automatically
        SceneManager.currentScene.instantiate(background)
        const statBar = background.addComponent(new StatBar());
        statBar.init(fillImage, getCurrent, getMax);
        return statBar;
    }

    makeFloorLabel() {
        const floorLabel = SceneManager.currentScene.instantiate(
            new UITextGameObject()
        )

        const rect = floorLabel.getComponent(RectTransform)
        rect.setPivotAndAnchors(Vector2.topLeft)
        rect.anchoredPosition = new Vector2(20, 20)

        this.floorText = floorLabel.getComponent(UIText)
        this.floorText.font = "20px Arial"
        this.floorText.color = Color.white
        this.floorText.text = `Floor ${GameSession.floor}`
    }

    start() {
        this.player = GameObject.find("Player")
        if (!this.player) return
        this.health = this.player.getComponent(Health)
        this.attributes = this.player.getComponent(Attributes)
        this.healthBar = this.buildBar(Color.red, new Vector2(20, -20), new Vector2(20, 120), "vertical", () => this.health.currentHealth, () => this.health.maxHealth)
        this.manaBar = this.buildBar(Color.blue, new Vector2(50, -20), new Vector2(20, 120), "vertical", () => this.attributes.currentSpellPoints, () => this.attributes.maxSpellPoints)
        this.fatigueBar = this.buildBar(Color.green, new Vector2(80, -20), new Vector2(20, 120), "vertical", () => this.attributes.currentFatigue, () => this.attributes.maxFatigue)
        this.xpBar = this.buildBar(Color.yellow, new Vector2(20, -148), new Vector2(80, 6), "horizontal", () => this.attributes.experienceIntoLevel, () => this.attributes.experienceForLevel)
        this.floorLabel = this.makeFloorLabel()
    }

    update() {
        if (!this.floorText) return
        this.floorText.text = `Floor ${GameSession.floor + 1}` 
    }
}