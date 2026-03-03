class RigidBody extends Component{
    acceleration = new Vector2(0,0)
    gravity = new Vector2(0,0)
    velocity = new Vector2(0,0)
    fixedUpdate(){
        const allAcceleration = this.gravity.add(this.acceleration)
        this.acceleration = new Vector2(0,0)
        this.velocity = this.velocity.add(allAcceleration.times(Time.deltaTime))
        this.transform.position = this.transform.position.add(this.velocity.times(Time.deltaTime))
    }
}