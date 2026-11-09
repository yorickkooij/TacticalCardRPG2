using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System.Collections.Generic;
using GameManagement.GameObjects;
using UI;
using GameManagement.UI;
using GameManagement.Animators;

namespace GameManagement
{
    public class GameState
    {
        protected List<GameObject> gamestateObjects = new List<GameObject>();
        List<GameObject> removelist = new List<GameObject>(); 
        string name;
        public UISystem ui;
        public Tooltip tip;

        public AnimatorSystem animators = new AnimatorSystem();

        /// <summary>
        /// Create a new gamestate
        /// </summary>
        /// <param name="name">name of this gamestate</param>
        public GameState(string name)
        {
            GameStateManager.Get.AddGameState(name, this);
            this.name = name;
            GameStateManager.Get.ForceCurrentGameState(this);
            ui = new UISystem();
        }

        /// <summary>
        /// Update this gamestate. Done from the gamestate manager
        /// </summary>
        public virtual void Update(GameTime gameTime)
        {
            animators.Update(gameTime);
            foreach (GameObject obj in gamestateObjects)
            {
                obj.Update(gameTime);
            }
            foreach (GameObject obj in removelist)
            {
                gamestateObjects.Remove(obj);
            }
            removelist.Clear();
            ui.Update(gameTime);
            if (tip != null)
            {
                tip.Update(gameTime);
                if (tip.deleteTip|| InputHelper.Get.MouseLeftButtonPressed())
                    tip = null;
            }
        }

        /// <summary>
        /// Draw this gamestate. Done from the gamestate manager
        /// </summary>
        public virtual void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            foreach (GameObject obj in gamestateObjects)
            {
                obj.Draw(gameTime, spriteBatch);
            }
            ui.Draw(gameTime, spriteBatch);
            if (tip != null) tip.Draw(gameTime, spriteBatch);
        }

        /// <summary>
        /// Reset this gamestate
        /// </summary>
        public virtual void Reset()
        {
        }

        /// <summary>
        /// This method is called once on the moment when this state become the current state (and it wasn't before)
        /// </summary>
        public virtual void onActivation()
        {
        }

        /// <summary>
        /// Add a GameObjectContainer to this gamestate.
        /// </summary>
        /// <param name="container"></param>
        public void AddObject(GameObject obj)
        {
            gamestateObjects.Add(obj);
        }
        public void RemoveObject(GameObject obj)
        {
            removelist.Add(obj);
        }

        public virtual void ResolutionChanged()
        {

        }

        /// <summary>
        /// Get the list of GameObjectContainers
        /// </summary>
        public List<GameObject> GamestateObjects
        {
            get { return gamestateObjects; }
        }

        /// <summary>
        /// Get the name of this state
        /// </summary>
        public string Name
        {
            get { return name; }
            set { name = value; }
        }

        public static GameState Current
        {
            get { return GameStateManager.Get.CurrentGameState; }
        }

    }
}