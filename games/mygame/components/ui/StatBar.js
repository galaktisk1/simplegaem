class StatBar extends Component {
    /** @type {UIImage | null} */
    fill = null
    /** @type {(() => number) | null} */
    getCurrent = null
    /** @type {(() => number) | null} */
    getMax = null

    /**
     * Initializes the stat bar with the fill element and functions to get the current and maximum values.
     *
     * @param {UIImage} fill - The UI element representing the fill of the stat bar.
     * @param {() => number} getCurrent - Function that returns the current value of the stat.
     * @param {() => number} getMax - Function that returns the maximum value of the stat.
     * @returns {void}
     */

    init(fill, getCurrent, getMax) {
        this.fill = fill
        this.getCurrent = getCurrent
        this.getMax = getMax
    }

    update() {
        if (this.fill && this.getCurrent && this.getMax) {
            this.fill.fillAmount = this.getCurrent() / this.getMax()
        }
    }
}