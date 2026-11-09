using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement;
using UI;

namespace TacticalCardRPG.UI
{
    class CardDisplay : WindowObject
    {
        Card card;
        int zoom;
        public CardDisplay(Card c, int zoom)
        {
            card = c;
            this.zoom = zoom;
            this.Size = new Rectangle(0, 0, 66 * zoom, 66 * zoom);
        }
        public override void Draw(SpriteBatch s, Point Offset)
        {
            base.Draw(s, Offset);
            card.Draw(s, this.Offset, zoom,0);
        }
    }
}
