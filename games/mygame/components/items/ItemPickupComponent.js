class ItemPickupComponent extends Component {
    isCollected = false
    start() {
        this.popupmanager = GameObject.find("PopUpManager").getComponent(PopUpManager)
        this.msgmanager = GameObject.find("MessageManager").getComponent(MessageManager)
    }

    update() {
        if (this.gameObject.itemDef?.id !== "key") return
        const player = GameObject.find("Player")
        if (!player || player.markForDestroy) return
        Debug.drawLine(player.transform.position, this.transform.position, "yellow")
    }

    collect() {
        if (!this.isCollected) {
            const player = GameObject.find("Player")
            if (!player) return
            const playerinv = player.getComponent(Inventory)
            const item = this.gameObject

            // debug
            console.log("Picked up item:", item)
            // Check if the item is gold and handle accordingly
            if (item.itemDef.id === "gold") {
                GameSession.gold += item.amount
            }
            else {
                if (item.itemDef.id === "key") {
                    this.popupmanager.showPopup("Key Get", player, "yellow")
                }
                playerinv.addItem(item)
            }
            console.log(playerinv.inventory)
            this.isCollected = true
            this.msgmanager.showMessage(`You picked up a ${item.itemDef.name}`, 3)
            item.destroy()
        }
    }

    onTriggerStay(other) {
        if (!this.isCollected && other.name === "Player") {
            this.collect()
        }
    }
}
