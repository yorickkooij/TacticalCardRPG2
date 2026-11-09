using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using TacticalCardRPG.UI;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG.AI
{
    public interface ICardPlaceAI
    {
        PlaceMove[] getMoves(Field field, Card[] hand, Player myPlayer);
    }
    public interface IBattleAI
    {
        AttackType chooseAttack(Unit aiCard, Unit enemycard);
        Unit chooseCharacter(Unit[] aiCards, Unit[] enemycards);
    }
    public interface IMovementAI
    {
        IMove[] getMoves(Field field, Player myPlayer);
    }
    public abstract class AbstractAI
    {
        protected ICardPlaceAI cardplacePart;
        public IBattleAI battlePart;
        protected IMovementAI movePart;
        protected Player myPlayer;

        public AbstractAI(ICardPlaceAI c, IBattleAI b, IMovementAI m, Player myPlayer)
        {
            cardplacePart = c;
            battlePart = b;
            movePart = m;
            this.myPlayer = myPlayer;
        }

        public abstract void StartCardPlacePhase(Action onDone);

        public abstract void StartMovementPhase(Action onDone);
    }
}
