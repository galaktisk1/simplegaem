class UIText extends Component {
    static requires = [RectTransform]

    text = ""
    color = Color.white
    fontSize = 20
    font = "Arial"
    // top left default alignment
    horizontal = "left" // "left", "center", "right"
    vertical = "top" // "top", "middle", "bottom"

    draw(ctx) {
        ctx.save()
        // solve rectangle alignment for text
        const rect = this.transform.rect

        let x = null
        if (this.horizontal === "left") {
            x = rect.x
        } else if (this.horizontal === "center") {
            x = rect.x + rect.width / 2
        } else if (this.horizontal === "right") {
            x = rect.x + rect.width
        } else {
            console.warn(`Unknown horizontal alignment: ${this.horizontal}`)
        }

        let y = null
        if (this.vertical === "top") {
            y = rect.y
        } else if (this.vertical === "middle") {
            y = rect.y + rect.height / 2
        } else if (this.vertical === "bottom") {
            y = rect.y + rect.height
        } else {
            console.warn(`Unknown vertical alignment: ${this.vertical}`)
        }


        // same as TextLabel vvv
        ctx.fillStyle = this.color.toString()
        ctx.font = `${this.fontSize}px ${this.font}`
        const measuredWidth = ctx.measureText(this.text).width
        let fittedSize = this.fontSize

        if (measuredWidth > rect.width && measuredWidth > 0) {
            fittedSize = Math.max(8, this.fontSize * (rect.width / measuredWidth))
        }

        ctx.font = `${fittedSize}px ${this.font}`
        ctx.textAlign = this.horizontal
        ctx.textBaseline = this.vertical
        ctx.fillText(this.text, x, y)
        ctx.restore()
    }
}