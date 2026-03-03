// Please carefully review the rules about academic integrity found in the academicIntegrity.md file found at the root of this project.

/**
 * Base class for all scenes
 * 
 * See https://docs.unity3d.com/ScriptReference/SceneManagement.Scene.html
 */
class Scene {
    gameObjects = []

    lastFrameMouseCollisions = []
    previousMouseDowns = []
    lastFrameCollisions = []

    instantiate(gameObject, position) {
        this.gameObjects.push(gameObject)
        gameObject.components[0].position = position
        return gameObject
    }

    update() {

        for(const gameObject of this.gameObjects){
            gameObject.broadcastMessage("fixedUpdate", [])
        }

        let thisFrameMouseCollisions = []
        let collidables = this.gameObjects.filter(go => go.getComponent(Collider))
        if (Input.mousePosition) {
            for (const collidable of collidables) {
                if (Collisions.isCollisionPointGameObject(Input.mousePosition, collidable))
                    thisFrameMouseCollisions.push(collidable)
            }
        }
        for (const collidable of thisFrameMouseCollisions) {
            if (this.lastFrameMouseCollisions.includes(collidable))
                collidable.broadcastMessage("onMouseOver")
            else
                collidable.broadcastMessage("onMouseEnter")
        }
        for (const collidable of this.lastFrameMouseCollisions) {
            if (!thisFrameMouseCollisions.includes(collidable)) {
                collidable.broadcastMessage("onMouseExit")
                this.previousMouseDowns = this.previousMouseDowns.filter(go => go != collidable)
            }
        }

        if (Input.mouseButtonsDownThisFrame.includes(0)) {
            for (const collidable of thisFrameMouseCollisions) {
                collidable.broadcastMessage("onMouseDown")
                if (!this.previousMouseDowns.includes(collidable)) {
                    this.previousMouseDowns.push(collidable)
                }
            }
        }

        if (Input.mouseButtonsUpThisFrame.includes(0)) {
            for (const collidable of thisFrameMouseCollisions) {
                collidable.broadcastMessage("onMouseUp")
                if (this.previousMouseDowns.includes(collidable)) {
                    collidable.broadcastMessage("onMouseUpAsButton")
                }
            }
            this.previousMouseDowns = []
        }

        if (Input.mouseButtonsDown.includes(0) && Input.mousePositionDelta?.magnitude != 0) {
            const union = [...new Set([...thisFrameMouseCollisions, ...this.lastFrameMouseCollisions])]
            for (const collidable of union) {
                collidable.broadcastMessage("onMouseDrag")
                if (this.lastFrameMouseCollisions.includes(collidable)
                    && !thisFrameMouseCollisions.includes(collidable)) {
                    thisFrameMouseCollisions.push(collidable)
                }
            }
        }

        this.lastFrameMouseCollisions = thisFrameMouseCollisions

        //Now do collision resolution
        const thisFrameCollisions = []

        for (let i = 0; i < collidables.length; i++) {
            for (let j = i + 1; j < collidables.length; j++) {
                const a = collidables[i]
                const b = collidables[j]
                if (!a.getComponent(RigidBody) && !b.getComponent(RigidBody)) {
                    continue // We don't care of there isn't a rigid body
                }
                const result = Collisions.isCollisionGameObjectGameObject(a, b)
                if (!result) {
                    continue // We don't care if there isn't a collision
                }
                const collision = a.id < b.id ? [a, b, result] : [b, a, result.times(-1)]
                thisFrameCollisions.push(collision)
            }
        }

        for (const collision of thisFrameCollisions) {
            let type = "onCollision"
            if (collision[0].getComponent(Collider).isTrigger || collision[1].getComponent(Collider).isTrigger)
                type = "onTrigger"

            if (this.lastFrameCollisions.some(c => c[0] == collision[0] && c[1] == collision[1])) {
                collision[0].broadcastMessage(type + "Stay", [collision[1]])
                collision[1].broadcastMessage(type + "Stay", [collision[0]])
            }
            else {
                collision[0].broadcastMessage(type + "Enter", [collision[1]])
                collision[1].broadcastMessage(type + "Enter", [collision[0]])
            }

            //Now handle physics
            if (type == "onCollision") {
                if (collision[0].getComponent(RigidBody)) {
                    collision[0].transform.position = collision[0].transform.position.add(collision[2])
                }
                if (collision[1].getComponent(RigidBody)) {
                    collision[1].transform.position = collision[1].transform.position.add(collision[2].times(-1))
                }
            }
        }


        for (const collision of this.lastFrameCollisions) {
            let type = "onCollision"
            if (collision[0].getComponent(Collider).isTrigger || collision[1].getComponent(Collider).isTrigger)
                type = "onTrigger"

            if (!thisFrameCollisions.some(c => c[0] == collision[0] && c[1] == collision[1])) {
                collision[0].broadcastMessage(type + "Exit", [collision[1]])
                collision[1].broadcastMessage(type + "Exit", [collision[0]])
            }
        }

        this.lastFrameCollisions = thisFrameCollisions





        for (const gameObject of this.gameObjects) {
            gameObject.update()
        }


        //Call destroy on game objects marked for destroy
        this.gameObjects.filter(go => go.markForDestroy).forEach(go => go.broadcastMessage("onDestroy"))
        //Destroy game objects
        this.gameObjects = this.gameObjects.filter(go => !go.markForDestroy)
    }

    draw(ctx) {
        for (const gameObject of this.gameObjects) {
            gameObject.draw(ctx)
        }
    }
}

function instantiate(gameObject, position) {
    return Engine.currentScene.instantiate(gameObject, position)
}