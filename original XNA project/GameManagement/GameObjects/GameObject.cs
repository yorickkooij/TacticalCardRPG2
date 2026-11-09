using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;

namespace GameManagement.GameObjects
{
/// <summary>
/// Almost everything in the game is a GameObject
/// </summary>
public class GameObject
{
    protected Vector2 position, velocity;
    public float angle, scale;

    protected bool visible;
    protected GameObject parent = null;
    string id;
    string containerName, gameStateName;
    bool solid = true;

    protected Rectangle boundingBox;

    public GameObject(string id)
    {
        this.id = id;
    }

    public virtual void Update(GameTime gameTime)
    {
    }

    public virtual void Draw(GameTime gameTime, SpriteBatch s)
    {
    }

    public Vector2 RandomPositionInBoundingBox()
    {
        Random random = new Random();
        return new Vector2(random.Next(BoundingBox.Left,BoundingBox.Right),random.Next(BoundingBox.Top,BoundingBox.Bottom));
    }

    public bool Visible
    {
        get { return visible; }
        set { visible = value; }
    }

    public virtual Rectangle BoundingBox
    {
        get
        {
            Rectangle r = boundingBox;
            r.X += (int)GlobalPosition.X;
            r.Y += (int)GlobalPosition.Y;
            return r;
        }
    }
    public void SetBoundingBox(int width, int height, int xoffset = 0, int yoffset = 0)
    {
        boundingBox = new Rectangle(xoffset, yoffset, width, height);
    }
    public void SetBoundingBox(Rectangle boundingBox)
    {
        this.boundingBox = boundingBox;
    }

    public Vector2 Velocity
    {
        get { return velocity; }
        set { velocity = value; }
    }
    
    public Vector2 Position
    {
        get { return position; }
        set { position = value; }
    }

    public virtual Vector2 GlobalPosition
    {
        get
        {
            if (parent != null)
                return parent.GlobalPosition + this.Position;
            else
                return this.Position;
        }
        set
        {
            if (parent != null)
                this.position = value - parent.GlobalPosition;
            else
                this.position = value;
        }
    }
    public virtual Vector2 DrawPosition
    {
        get
        {
            return GlobalPosition - Camera.Get.pos;
        }
    }

    public GameObject Parent
    {
        get { return parent; }
        set { parent = value; }
    }

    public string ID
    {
        get { return id; }
        set { id = value; }
    }

    public string Container
    {
        get { return containerName; }
        set { containerName = value; }
    }

    public virtual int Width
    {
        get { return boundingBox.Width; }
        set { boundingBox.Width = value; }
    }

    public virtual int Height
    {
        get { return boundingBox.Height; }
        set { boundingBox.Height = value; }
    }

    public string GameStateName
    {
        get { return gameStateName; }
        set { gameStateName = value; }
    }

    public virtual bool Solid
    {
        get { return solid; }
        set { solid = value; }
    }
}


}