using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace GameManagement.GameObjects
{
/// <summary>
/// This class is a list of gameobjects
/// </summary>
public class GameObjectList : GameObject
{
    List<GameObject> objectList;
    protected List<GameObject> removeList,AddList;
    bool updating = false;
    bool toDraw;

    /// <summary>
    /// Create a new list
    /// </summary>
    public GameObjectList(string name = "")
        : base(name)
    {
        objectList = new List<GameObject>();
        removeList = new List<GameObject>();
        AddList = new List<GameObject>();
    }

    /// <summary>
    /// Update all objects in the list
    /// </summary>
    /// <param name="gameTime"></param>
    public override void Update(GameTime gameTime)
    {
        updating = true;
        foreach (GameObject g in removeList)
        {
            objectList.Remove(g);
        }
        removeList.Clear();
        foreach (GameObject g in objectList)
        {
            g.Update(gameTime);
        }
        foreach (GameObject g in AddList)
        {
            objectList.Add(g);
        }
        AddList.Clear();
        updating = false;
        
    }

    /// <summary>
    /// Add an object to the objectlist
    /// </summary>
    /// <param name="o"></param>
    public void Add(GameObject o)
    {
        if (updating)//So that the list cannot get modified while it is being updated.
        {
            AddList.Add(o);
            o.GameStateName = this.GameStateName;
        }
        else
        {
            objectList.Add(o);
            o.GameStateName = this.GameStateName;
        }
    }
    public void Remove(GameObject o)
    {
        removeList.Add(o);
    }
    /// <summary>
    /// get the list of objects
    /// </summary>
    public List<GameObject> List
    {
        get { return objectList; }
    }

    /// <summary>
    /// Draw all objects in the list
    /// </summary>
    /// <param name="s"></param>
    public override void Draw(GameTime gameTime, SpriteBatch s)
    {
        foreach (GameObject g in objectList)
        {
            g.Draw(gameTime, s);
        }
    }

    /// <summary>
    /// Returns a list of all the objects in this container
    /// </summary>
    /// <returns>A list of all GameObjects in this container</returns>
    public List<GameObject> ObjectList( )
    {
        return objectList;
    }

    public void Clear()
    {
        foreach (GameObject o in objectList)
            removeList.Add(o);
    }
}


}