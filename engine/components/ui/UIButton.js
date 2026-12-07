class UIButton extends Component {
    static requires = [UIImage]
    
    interactable = true
    isPressed = false
    
    normalColor = Color.white
    highlightedColor = Color.from32(245, 245, 245)
    pressedColor = Color.from32(200, 200, 200)
    // 128 is half opacity
    disabledColor = Color.from32(200, 200, 200, 128)
    
    onClick = []
    onRightClick = []
    isRightPressed = false

    addListener(listener) {
        this.onClick.push(listener)
    }
    addRightListener(listener) {
        this.onRightClick.push(listener)
    }

    isMouseOver() {
        if (!Input.mousePosition) {
            return false
        }
        return this.transform.containsScreenPoint(Input.mousePosition)
    }

    start() {
        this.image = this.gameObject.getComponent(UIImage)
    }

    update() {
        // disabled
        if (!this.interactable) {
            this.image.tint = this.disabledColor
            return
        }
        const hovered = this.isMouseOver()
        
        // left press starts
        if (hovered && Input.getMouseButtonDown(0)) {
            this.isPressed = true
        }
        
        // press ends
        if (Input.getMouseButtonUp(0)) {
            if (this.isPressed && hovered) {
                // forEach runs all click listeners
                this.onClick.forEach(listener => listener())
            }
            this.isPressed = false
        }

        // right press starts
        if (hovered && Input.getMouseButtonDown(2)) {
            this.isRightPressed = true
        }

        // right press ends
        if (Input.getMouseButtonUp(2)) {
            if (this.isRightPressed && hovered) {
                this.onRightClick.forEach(listener => listener())
            }
            this.isRightPressed = false
        }

        // set tint based on state
        if (this.isPressed && hovered) {
            this.image.tint = this.pressedColor
        } else if (hovered) {
            this.image.tint = this.highlightedColor
        } else {
            this.image.tint = this.normalColor
        }
    }


}